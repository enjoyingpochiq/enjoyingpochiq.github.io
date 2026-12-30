// Lo que el mapa de técnicas (/mapa/) no puede sacar solo de la «cadena» de cada write-up. Todo es opcional: una
// técnica que no esté aquí sale igual, como una esfera. La clave es el nombre en español, sin lo que va entre paréntesis.
import type { Paso } from './portada';

export interface DatosTecnica {
  // El dibujo que forman sus partículas (src/scripts/objetos.ts)
  objeto?: Paso['objeto'];
  // Las entradas del blog que la explican, por su slug. Las que la llevan como etiqueta se añaden solas
  entradas?: string[];
  // Su nombre en inglés, si ningún write-up traducido lo dice ya
  en?: string;
}

// Pasos de la cadena que no son una técnica, sino el punto de partida
export const omitir = ['Brecha asumida', 'Assumed breach'];

export const tecnicas: Record<string, DatosTecnica> = {
  'Autenticación Kerberos': { objeto: 'ticket' },
  'AS-REP Roasting': { objeto: 'ticket' },
  'Crackeo de Excel': { objeto: 'tabla' },
  'Kerberoasting dirigido': { objeto: 'diana', entradas: ['targeted-kerberoasting-writespn'] },
  WinRM: { objeto: 'terminal' },
  'Restauración de usuario borrado': { objeto: 'usuario', entradas: ['restaurar-objetos-borrados-ad'] },
  DPAPI: { objeto: 'candado' },
  'Clave SSH': { objeto: 'llave' },
  'NTDS.dit offline': { objeto: 'disco' },
  DCSync: { objeto: 'disco' },
  'Overpass-the-Hash': { objeto: 'almohadilla' },
  'Pass-the-Hash': { objeto: 'almohadilla' },
  GenericAll: { objeto: 'usuario', entradas: ['cadena-abuso-acl'] },
  ForceChangePassword: { objeto: 'llave', entradas: ['cadena-abuso-acl'] },
  WriteDacl: { objeto: 'llave', entradas: ['cadena-abuso-acl'] },
  'Sesión nula RPC': { en: 'RPC null session' },
};
