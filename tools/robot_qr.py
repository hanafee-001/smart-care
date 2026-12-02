"""Generate a QR locally. The URL is public, not a token. pip install qrcode[pil]."""
import argparse
from urllib.parse import urlsplit
import qrcode
p=argparse.ArgumentParser()
p.add_argument('url',help='Phone-reachable URL, ending in /robot/phone')
p.add_argument('--output',default='robot_phone_qr.png')
a=p.parse_args()
u=urlsplit(a.url)
if u.scheme not in ('http','https') or not u.hostname or u.username or u.password or u.path.rstrip('/')!='/robot/phone' or u.query or u.fragment:
    p.error('Use an http(s) URL ending in /robot/phone, without credentials, query, or fragment')
if u.scheme!='https': print('WARNING: HTTP is for isolated demo only; use trusted HTTPS for real accounts.')
qrcode.make(a.url).save(a.output)
print(a.output)
