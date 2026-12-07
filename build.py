import os, re

root = r'C:\Users\rkrif\OneDrive\Documents\Default Project\MissionComeback'
src = os.path.join(root, 'src')
tpl = open(os.path.join(src, 'index.template.html'), encoding='utf-8').read()
css = open(os.path.join(src, 'app.css'), encoding='utf-8').read()
seed = open(os.path.join(src, 'seed.js'), encoding='utf-8').read()
app = open(os.path.join(src, 'app.js'), encoding='utf-8').read()

# avoid accidental script termination inside inline data
seed = seed.replace('</', '<\\/')
app = app.replace('</script>', '<\\/script>')

out = tpl.replace('/*__CSS__*/', css).replace('/*__SEED__*/', seed).replace('/*__APP__*/', app)
path = os.path.join(root, 'index.html')
open(path, 'w', encoding='utf-8', newline='\n').write(out)
print('built', path, os.path.getsize(path), 'bytes')
