"""Assemble a single offline HTML document. No account file is needed."""
import json, base64, re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def build(initial=None):
 def read(name):return (root/'src'/name).read_text('utf8').strip()
 html=read('page.html')
 for marker,name in [('STYLE','style.css'),('ENGINE','engine.js'),('APP','app.js'),('ARCHIVE','archive.js'),('ACCOUNTUI','account-ui.js'),('DATA','data.json'),('MOREHTML','modules.html'),('PLANNER','planners.js'),('TOOLS','modules.js'),('SEASON','season.json'),('KITCSS','modules.css'),('SCAN','scan.js'),('SESSION','session.js')]:
  html=html.replace('/*'+marker+'*/',read(name))
 critter=(root/'critter.html').read_text('utf8')
 critter=re.sub(r'<link[^>]*fonts\.googleapis\.com[^>]*>', '',critter)
 critter=critter.replace("iconCanvas.getContext('2d')","iconCanvas.getContext('2d', {willReadFrequently:true})")
 html=html.replace('/*CRITTER*/',base64.b64encode(critter.encode('utf8')).decode())
 icons=['data:image/png;base64,'+base64.b64encode((root/'src'/'ingredients'/(name.lower()+'.png')).read_bytes()).decode() for name in json.loads(read('season.json'))['ing']]
 html=html.replace('/*ICONS*/',json.dumps(icons))
 monuments=json.loads(read('season.json'))['mon']
 tiles={m['id']:'data:image/png;base64,'+base64.b64encode((root/'src'/'monuments'/(str(m['id'])+'.png')).read_bytes()).decode() for m in monuments}
 assert len(set(tiles.values()))==len(monuments)
 html=html.replace('/*MONART*/',json.dumps(tiles))
 html=html.replace('</html>', '<!--\nRawrzcookie coefficient and quality-of-life data\n'+(root/'THIRD-PARTY-NOTICES.txt').read_text('utf-8').strip()+'\n-->\n</html>')
 return html.replace('/*START*/',json.dumps(initial,separators=(',',':')).replace('<',r'\u003c'))
if __name__=='__main__':
 (root/'index.html').write_text(build(),encoding='utf-8',newline='\n')
 print('Public page built')
