from __future__ import annotations

from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from json import dumps
from os import getenv


class WorkBuddyHandler(BaseHTTPRequestHandler):
	def _send_json(self, status_code: int, payload: dict[str, object]) -> None:
		body = dumps(payload).encode('utf-8')
		self.send_response(status_code)
		self.send_header('Content-Type', 'application/json; charset=utf-8')
		self.send_header('Content-Length', str(len(body)))
		self.send_header('Access-Control-Allow-Origin', '*')
		self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
		self.send_header('Access-Control-Allow-Headers', 'Content-Type')
		self.end_headers()
		self.wfile.write(body)

	def do_OPTIONS(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
		self.send_response(204)
		self.send_header('Access-Control-Allow-Origin', '*')
		self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
		self.send_header('Access-Control-Allow-Headers', 'Content-Type')
		self.end_headers()

	def do_GET(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API
		if self.path == '/api/health':
			self._send_json(
				200,
				{
					'status': 'ok',
					'service': 'work-buddy-backend',
					'timestamp': datetime.now(timezone.utc).isoformat(),
				},
			)
			return

		if self.path == '/api/message':
			self._send_json(
				200,
				{
					'message': 'Backend connected successfully.',
				},
			)
			return

		self._send_json(
			404,
			{
				'error': 'Not found',
				'available_routes': ['/api/health', '/api/message'],
			},
		)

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
