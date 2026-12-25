"""Local preview: python3 server/life.py. Optional model configuration in README."""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import BoundedSemaphore
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
HOST = '127.0.0.1'
PORT = 39706
URL = os.getenv('LIFE_CHAT_URL', '')
MODEL = os.getenv('LIFE_CHAT_MODEL')
KEY = os.getenv('LIFE_CHAT_KEY')
endpoint = urlsplit(URL)
OLLAMA = endpoint.path == '/api/chat' and endpoint.hostname in ('localhost', '127.0.0.1', '::1')
if URL and not (endpoint.scheme == 'https' or
                (endpoint.scheme == 'http' and endpoint.hostname in ('127.0.0.1', 'localhost', '::1'))):
    raise ValueError('Use HTTPS or a local model.')
slots = BoundedSemaphore(2)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Site(SimpleHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(30)

    def send_head(self):
        path = urlsplit(self.path).path
        file = (ROOT / (path.lstrip('/') or 'index.html')).resolve()
        if (not file.is_relative_to(ROOT) or not file.is_file() or
                file.relative_to(ROOT).parts[0] in ('server', '.git', '.worktree') or
                file.suffix not in {'.html','.css','.js','.webp','.png','.jpg','.svg','.json','.woff2','.mp3','.txt'}):
            return self.send_error(404)
        if file == ROOT / 'index.html' and URL and MODEL:
            from io import BytesIO
            data = file.read_bytes().replace(b'</head>', b'<meta name="life-chat" content="enabled"></head>')
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            return BytesIO(data)
        return super().send_head()

    def do_POST(self):
        if not (self.path == '/api/life' and URL and MODEL):
            return self.send_error(404)
        if (self.headers.get('Host') != f'{HOST}:{PORT}' or
                self.headers.get('Origin') != f'http://{HOST}:{PORT}' or
                self.headers.get_content_type() != 'application/json'):
            return self.send_error(403)
        if not slots.acquire(False):
            return self.send_error(429)
        try:
            length = int(self.headers['Content-Length'])
            if not 0 < length <= 32000:
                return self.send_error(413)
            body = json.loads(self.rfile.read(length))
            profile = body['profile']
            messages = body['messages']
            if not isinstance(profile,str) or len(profile)>160 or not isinstance(messages,list) or not 1<=len(messages)<=7:
                return self.send_error(400)
            prompt = ('Play a fictional silicon individual. Reply briefly, in the user’s language. '
                      'Use the given specialty, signal and cultural values in concrete examples. Never claim real telemetry or sentience. Profile data: '+profile)
            turns = [dict(role='system', content=prompt)]
            for i,m in enumerate(messages):
                if (m['role'] != ('user','assistant')[i%2] or not isinstance(m['content'],str)
                        or len(m['content'])>2400):
                    return self.send_error(400)
                turns.append(dict(role=m['role'],content=m['content']))
            headers={'Content-Type':'application/json'}
            if KEY:
                headers['Authorization']='Bearer '+KEY
            payload = dict(model=MODEL, messages=turns)
            if OLLAMA:
                payload.update(stream=False, think=False, options={'num_predict':220})
            else:
                payload.update(max_tokens=220)
            data=json.dumps(payload).encode()
            with build_opener(NoRedirect).open(Request(URL,data=data,headers=headers),timeout=24) as response:
                result = json.load(response)
                answer = (result if OLLAMA else result['choices'][0])['message']['content']
            data=json.dumps({'answer':answer[:2000]}).encode()
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.send_header('Cache-Control','no-store')
            self.end_headers()
            self.wfile.write(data)
        except (KeyError,TypeError,ValueError,IndexError):
            self.send_error(400)
        except OSError:
            self.send_error(502)
        finally:
            slots.release()


if __name__ == '__main__':
    os.chdir(ROOT)
    print(f'http://{HOST}:{PORT}/#life', flush=True)
    ThreadingHTTPServer((HOST,PORT),Site).serve_forever()
