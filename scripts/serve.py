"""Serve the preview locally and refresh the schedule while the app is running."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from time import sleep
from refresh_nfl import ROOT, main as refresh

def refresh_loop():
    while True:
        try:
            refresh()
        except Exception as exc:
            print(f'Schedule refresh unavailable. Keeping saved snapshot: {exc}', flush=True)
            sleep(900)
        else:
            sleep(21600)

class Preview(SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.split('?')[0].endswith('schedule-update.json'):
            self.send_header('Cache-Control','no-store')
        super().end_headers()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',4178),partial(Preview,directory=ROOT/'dist')) as server:
        Thread(target=refresh_loop,daemon=True).start()
        server.serve_forever()
