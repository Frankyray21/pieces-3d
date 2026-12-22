# Plans « comment ça marche » de la DU311 sur roues : moteur diesel, surcompresseur, avance, tête, carrousel, actionneur (outils et tableaux dans meca_du311.py).
#   blender -b --factory-startup -P meca_du311-std.py -- du311-std
import os
NOM='du311-std'; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'meca_du311.py'),encoding='utf-8').read(),'meca_du311.py','exec'))
