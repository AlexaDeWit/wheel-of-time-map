// The kits for a page that models their parts by itself, as the gallery does. The map has its worker send them over.
import { bring } from '../layers/settlements/shapes';
import { drawable } from './geometry';
import { formOf, shaped } from './shapes';

export { allKits } from './found';
bring((name) => drawable(shaped(formOf(name))));
