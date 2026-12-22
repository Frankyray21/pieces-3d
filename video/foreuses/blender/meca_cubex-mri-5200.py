# Plans « comment ça marche » de la Cubex 5200 : les mêmes que la 6200, mais le dernier tableau ouvre le surcompresseur (la 6200 n'en a pas).
#   blender -b --factory-startup -P meca_cubex-mri-5200.py -- cubex-mri-5200
import os
NOM='cubex-mri-5200'; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'meca_cubex-mri-6200.py'),encoding='utf-8').read(),'meca_cubex-mri-6200.py','exec'))
