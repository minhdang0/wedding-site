import sys,re
root=sys.argv[1]
def ed(p,f):
    s=open(root+p,encoding='utf-8').read(); n=f(s)
    if n==s: print('NOCHANGE',p)
    open(root+p,'w',encoding='utf-8').write(n)
ed('app.config.ts',lambda s:s.replace("import { provideHttpClient, withFetch } from '@angular/common/http';","import { provideHttpClient, withFetch, withInterceptors, withNoXsrfProtection } from '@angular/common/http';\nimport { apiInterceptors, provideApiConfig } from './core/http';").replace("    provideHttpClient(withFetch()),","""    // HttpClient: cookie httpOnly + tự refresh token + CSRF (xem core/http). Tắt XSRF mặc định vì đã tự làm (hỗ trợ cả API khác tên miền)
    provideHttpClient(withFetch(), withInterceptors(apiInterceptors), withNoXsrfProtection()),
    // địa chỉ API: '/api' (dev đi qua proxy.conf.json tới Spring Boot :8080)
    provideApiConfig({ baseUrl: '/api' }),"""))
imp="import { safeInvitationUrl } from '{rel}shared/utils/safe-url';\n"
def add_imp(s,rel):
    i=s.index('\n\n',s.rfind('\nimport '))
    return s[:i]+'\n'+imp.replace('{rel}',rel).rstrip('\n')+s[i:]
ed('shared/components/phone-frame/phone-frame.ts',lambda s:add_imp(s.replace("bypassSecurityTrustResourceUrl(this.url())","bypassSecurityTrustResourceUrl(safeInvitationUrl(this.url()))"),'../../../'))
ed('shared/components/template-card/template-card.ts',lambda s:add_imp(s.replace("bypassSecurityTrustResourceUrl(this.template().url)","bypassSecurityTrustResourceUrl(safeInvitationUrl(this.template().url))"),'../../../'))
ed('features/demo/demo.ts',lambda s:add_imp(s.replace("return this.sanitizer.bypassSecurityTrustResourceUrl(url);","return this.sanitizer.bypassSecurityTrustResourceUrl(safeInvitationUrl(url));"),'../../'))
