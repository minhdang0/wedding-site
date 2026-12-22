import json,sys
root=sys.argv[1]
a=json.load(open(root+'angular.json'));pr=list(a['projects'].values())[0]
b=pr['architect']['build']['configurations']
b['production']['optimization']={"scripts":True,"styles":{"minify":True,"inlineCritical":False},"fonts":True}
sv=pr['architect']['serve']
sv.setdefault('options',{})['proxyConfig']='proxy.conf.json'
json.dump(a,open(root+'angular.json','w'),indent=2); open(root+'angular.json','a').write('\n')
v=json.load(open(root+'vercel.json'))
for r in v['rewrites']:
    if r['destination']=='/index.html': r['source']='/((?!api/|invitations/|data/|.*\\.[a-zA-Z0-9]+$).*)'
CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self'; frame-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
hs=[h for h in v['headers'] if h.get('source')!='/((?!invitations/).*)']
hs.insert(0,{"source":"/((?!invitations/).*)","headers":[
 {"key":"Content-Security-Policy","value":CSP},
 {"key":"X-Content-Type-Options","value":"nosniff"},
 {"key":"Referrer-Policy","value":"strict-origin-when-cross-origin"},
 {"key":"X-Frame-Options","value":"SAMEORIGIN"},
 {"key":"Permissions-Policy","value":"camera=(), microphone=(), geolocation=(), payment=()"}]})
v['headers']=hs
json.dump(v,open(root+'vercel.json','w'),indent=2,ensure_ascii=False); open(root+'vercel.json','a').write('\n')
print('ok')
