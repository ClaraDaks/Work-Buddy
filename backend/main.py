from __future__ import annotations

from cgi import FieldStorage
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from json import dumps, loads
from os import getenv
from typing import Any

from elevenlabs.client import ElevenLabs
from google import genai
from dotenv import load_dotenv
from pymongo import MongoClient


load_dotenv()

elevenlabs = ElevenLabs(api_key=getenv('ELEVENLABS_API_KEY'))
gemini_client = genai.Client(api_key=getenv('GEMINI_API_KEY'))
mongo_uri = getenv('MONGODB_URI') or getenv('MONGO_URI', 'mongodb://localhost:27017')
mongo_db_name = getenv('MONGODB_DB') or getenv('MONGO_DB', 'work-buddy')
mongo_client = MongoClient(mongo_uri)
mongo_db = mongo_client[mongo_db_name]
messages_collection = mongo_db['messages']
summaries_collection = mongo_db['summaries']


class WorkBuddyHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code: int, payload: dict[str, object]) -> None:
        body = dumps(payload).encode('utf-8')
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def _read_json_body(self) -> dict[str, object]:
        content_length = int(self.headers.get('Content-Length', '0'))
        if content_length <= 0:
            raise ValueError('Request body is required.')
        raw_body = self.rfile.read(content_length)
        if not raw_body:
            raise ValueError('Request body is empty.')
        parsed = loads(raw_body.decode('utf-8'))
        if not isinstance(parsed, dict):
            raise ValueError('Expected a JSON object.')
        return parsed

    def _read_uploaded_audio(self) -> tuple[Any, str]:
        content_type = self.headers.get('Content-Type', '')
        if 'multipart/form-data' not in content_type:
            content_length = int(self.headers.get('Content-Length', '0'))
            if content_length <= 0:
                raise ValueError('Expected an audio upload in the request body.')
            audio_bytes = self.rfile.read(content_length)
            if not audio_bytes:
                raise ValueError('The uploaded audio file is empty.')
            return BytesIO(audio_bytes), 'audio-upload'

        environ = {
            'REQUEST_METHOD': 'POST',
            'CONTENT_TYPE': content_type,
            'CONTENT_LENGTH': self.headers.get('Content-Length', '0'),
        }
        form = FieldStorage(fp=self.rfile, headers=self.headers, environ=environ, keep_blank_values=True)
        if 'audio' not in form:
            raise ValueError('Missing audio upload field named audio.')
        audio_field = form['audio']
        audio_file = getattr(audio_field, 'file', None)
        if audio_file is None:
            raise ValueError('The uploaded audio file is empty.')
        if hasattr(audio_file, 'seek'):
            audio_file.seek(0)
        filename = getattr(audio_field, 'filename', 'audio-upload') or 'audio-upload'
        return audio_file, filename

    def do_GET(self) -> None:  # noqa: N802
        if self.path == '/api/health':
            self._send_json(200, {
                'status': 'ok',
                'service': 'work-buddy-backend',
                'timestamp': datetime.now(timezone.utc).isoformat(),
            })
            return

        if self.path == '/api/message':
            self._send_json(200, {'message': 'Backend connected successfully.'})
            return

        if self.path in ('/api/chat', '/api/transcribe', '/api/summary'):
            self._send_json(405, {'error': f'Use POST for {self.path}.'})
            return

        self._send_json(404, {
            'error': 'Not found',
            'available_routes': ['/api/health', '/api/message', '/api/chat', '/api/transcribe', '/api/summary'],
        })

    def do_POST(self) -> None:  # noqa: N802
        if self.path == '/api/chat':
            if not getenv('GEMINI_API_KEY'):
                self._send_json(500, {'error': 'GEMINI_API_KEY is not configured.'})
                return
            try:
                body = self._read_json_body()
                messages = body.get('messages')
                boss_id = body.get('bossId', 'unknown')
                employee_id = body.get('employeeId', 'unknown')
                team_id = body.get('teamId')
                conversation_id = body.get('conversationId')
                if not isinstance(messages, list) or not messages:
                    raise ValueError('messages must be a non-empty array.')

                contents: list[dict[str, object]] = []
                for message in messages:
                    if not isinstance(message, dict):
                        continue
                    role = message.get('role')
                    content = message.get('content')
                    if role not in ('user', 'assistant') or not isinstance(content, str):
                        continue
                    contents.append({
                        'role': 'user' if role == 'user' else 'model',
                        'parts': [{'text': content}],
                    })

                if not contents:
                    raise ValueError('No valid chat messages were provided.')

                print(f'[backend] /api/chat -- {len(contents)} message(s), employee={employee_id}, team={team_id}')

                response = gemini_client.models.generate_content(
                    model='gemma-4-26b-a4b-it',
                    contents=contents,
                )
                reply_text = (response.text or '').strip()
                if not reply_text:
                    raise RuntimeError('Gemini returned an empty response.')

                print(f'[backend] /api/chat -- Gemini replied ({len(reply_text)} chars)')

                created_at = datetime.now(timezone.utc)
                user_documents: list[dict[str, object]] = []
                for message in messages:
                    if not isinstance(message, dict):
                        continue
                    role = message.get('role')
                    content = message.get('content')
                    if role != 'user' or not isinstance(content, str) or not content.strip():
                        continue
                    user_documents.append({
                        'bossId': boss_id,
                        'employeeId': employee_id,
                        'teamId': team_id,
                        'conversationId': conversation_id,
                        'role': 'user',
                        'content': content,
                        'createdAt': created_at,
                    })

                assistant_document = {
                    'bossId': boss_id,
                    'employeeId': employee_id,
                    'teamId': team_id,
                    'conversationId': conversation_id,
                    'role': 'assistant',
                    'content': reply_text,
                    'createdAt': created_at,
                }

                if user_documents:
                    messages_collection.insert_many(user_documents + [assistant_document])
                else:
                    messages_collection.insert_one(assistant_document)

                self._send_json(200, {'reply': reply_text})
                return
            except ValueError as exc:
                self._send_json(400, {'error': str(exc)})
                return
            except Exception as exc:
                print(f'[backend] /api/chat ERROR: {exc}')
                self._send_json(500, {'error': 'Chat failed.', 'details': str(exc)})
                return

        if self.path == '/api/summary':
            if not getenv('GEMINI_API_KEY'):
                self._send_json(500, {'error': 'GEMINI_API_KEY is not configured.'})
                return
            try:
                body = self._read_json_body()
                boss_id = body.get('bossId')
                team_id = body.get('teamId')
                limit = int(body.get('limit', 200))
                if not isinstance(boss_id, str) or not boss_id.strip():
                    raise ValueError('bossId is required.')

                query: dict[str, object] = {'bossId': boss_id, 'role': 'user'}
                if isinstance(team_id, str) and team_id.strip():
                    query['teamId'] = team_id

                cursor = messages_collection.find(query).sort('createdAt', 1).limit(limit)
                entries = list(cursor)
                if not entries:
                    self._send_json(200, {'summary': 'No feedback found yet for this boss.', 'sourceCount': 0})
                    return

                lines: list[str] = []
                for entry in entries:
                    emp = entry.get('employeeId', 'unknown')
                    content = entry.get('content', '')
                    if content:
                        lines.append(f'Employee {emp}: {content}')

                prompt = (
                    'You are summarizing anonymous employee feedback about a boss. '
                    'Provide a clear summary with key themes, sentiment, and 3 actionable suggestions. '
                    'Treat each line as a different employee.\n\nFeedback:\n' + '\n'.join(lines)
                )

                response = gemini_client.models.generate_content(
                    model='gemini-1.5-flash',
                    contents=[{'role': 'user', 'parts': [{'text': prompt}]}],
                )
                summary_text = (response.text or '').strip()
                if not summary_text:
                    raise RuntimeError('Gemini returned an empty summary.')

                summaries_collection.insert_one({
                    'bossId': boss_id,
                    'teamId': team_id,
                    'summary': summary_text,
                    'sourceCount': len(lines),
                    'createdAt': datetime.now(timezone.utc),
                })

                self._send_json(200, {'summary': summary_text, 'sourceCount': len(lines)})
                return
            except ValueError as exc:
                self._send_json(400, {'error': str(exc)})
                return
            except Exception as exc:
                print(f'[backend] /api/summary ERROR: {exc}')
                self._send_json(500, {'error': 'Summary generation failed.', 'details': str(exc)})
                return

        if self.path != '/api/transcribe':
            self._send_json(404, {'error': 'Not found'})
            return

        if not getenv('ELEVENLABS_API_KEY'):
            self._send_json(500, {'error': 'ELEVENLABS_API_KEY is not configured.'})
            return

        try:
            audio_file, filename = self._read_uploaded_audio()
            print(f'[backend] /api/transcribe -- file={filename}')
            transcription = elevenlabs.speech_to_text.convert(
                file=audio_file,
                model_id='scribe_v2',
                tag_audio_events=True,
                language_code='eng',
                diarize=True,
            )
            transcript_text = (
                getattr(transcription, 'text', None)
                or getattr(transcription, 'transcript', None)
                or str(transcription)
            )
            print(f'[backend] /api/transcribe -- {len(transcript_text)} chars')
            self._send_json(200, {'filename': filename, 'transcript': transcript_text})
            return
        except ValueError as exc:
            self._send_json(400, {'error': str(exc)})
            return
        except Exception as exc:
            print(f'[backend] /api/transcribe ERROR: {exc}')
            self._send_json(500, {'error': 'Transcription failed.', 'details': str(exc)})
            return

    def log_message(self, format: str, *args: object) -> None:  # noqa: A003
        return


def main() -> None:
    host = getenv('WORK_BUDDY_HOST', '127.0.0.1')
    port = int(getenv('WORK_BUDDY_PORT', '8000'))
    server = ThreadingHTTPServer((host, port), WorkBuddyHandler)
    print(f'Work Buddy backend running on http://{host}:{port}')
    server.serve_forever()


if __name__ == '__main__':
    main()
