# 화면에 쓰는 글자만 골라 글꼴을 index.html 안에 넣는다. 화면 문구에 새 글자를 더한 뒤 다시 돌린다.
# 실행: pip install fonttools brotli && python3 tools/bake_fonts.py   (원본 글꼴은 Google Fonts에서 받는다)
import base64,io,pathlib,re,urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont
P=pathlib.Path(__file__).resolve().parent.parent/'index.html'
FONTS={'3d':[('Tree Display','Diphylleia',400),('Tree Sans','IBM+Plex+Sans+KR:wght@400',400),('Tree Sans','IBM+Plex+Sans+KR:wght@600',600)],
       '2d':[('Tree Batang','Gowun+Batang:wght@700',700),('Tree Caps','IM+Fell+English+SC',400)]}
s=P.read_text(encoding='utf8')
body=re.sub(r'(?m)(^|\s)//(?!<<|>>|@@).*$|/\*.*?\*/|<!--(?!@@).*?-->','',re.sub(r'(?m)^.{20000,}$','',s))
chars=''.join(sorted({c for c in body if ord(c)>126}|{chr(c) for c in range(32,127)}))
def face(name,q,w):
    css=urllib.request.urlopen(urllib.request.Request('https://fonts.googleapis.com/css2?family='+q,headers={'User-Agent':'Mozilla/4.0'})).read().decode()
    f=TTFont(io.BytesIO(urllib.request.urlopen(re.search(r'https://[^)]+',css)[0]).read()))
    o=subset.Options();o.flavor='woff2';o.hinting=False;o.name_IDs=[0,1,2,4,6,13,14];o.layout_features=['kern','liga','ccmp','locl']
    t=subset.Subsetter(o);t.populate(text=chars);t.subset(f)
    for r in f['name'].names: # 고친 글꼴은 원래 이름을 쓰지 않는다(OFL의 예약 이름 조항)
        if r.nameID in(1,4):r.string=name
        if r.nameID==6:r.string=name.replace(' ','')
    b=io.BytesIO();f.flavor='woff2';f.save(b);print(name,w,len(f.getBestCmap()),'자',len(b.getvalue())//1024,'KB')
    return "@font-face{font-family:'%s';font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}"%(name,w,base64.b64encode(b.getvalue()).decode())
for k,l in FONTS.items():
    a,z='/*글꼴 '+k+'*/','/*글꼴 끝 '+k+'*/';i,j=s.index(a)+len(a),s.index(z)
    s=s[:i]+'\n'+'\n'.join(face(*x) for x in l)+'\n'+s[j:]
P.write_text(s,encoding='utf8')
