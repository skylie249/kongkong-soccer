import os
d=os.path.dirname(os.path.abspath(__file__))
r=lambda f:open(os.path.join(d,f),encoding='utf-8').read()
p=r('page.html').replace('/*@@CHARS@@*/',r('chars.js')).replace('/*@@GAME@@*/',r('game.js'))
eye=os.path.join(d,'eyecare.html')
if os.path.exists(eye) and 'kkeye-css' not in p:
    i=p.rfind('</body>');p=p[:i]+r('eyecare.html')+p[i:]
out=os.path.join(d,'..','index.html')
open(out,'w',encoding='utf-8').write(p)
print(len(p))
