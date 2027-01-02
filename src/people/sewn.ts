// A people's shapes, as the worker sews them. Without one, the page does the same.
import { humanBones, modelOf } from './cast';
import type { Bones, Model } from './crowd';
import { allFolk } from './folk';

export interface Order { folk: string; /** With the bones, which all share. */ bones: boolean }
export interface Sewn { folk: string; models: Model[]; bones: Bones | null }
export const sewn = ({ folk, bones }: Order): Sewn => ({ folk, bones: bones ? humanBones() : null, models: allFolk.find((f) => f.id === folk)!.looks.map((l) => modelOf(allFolk.find((f) => f.id === folk)!, l)) });
