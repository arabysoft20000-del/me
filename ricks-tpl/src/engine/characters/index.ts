// Reusable 52-character library imported from characters-52-specs.zip.
// Every original JSON spec is preserved in src/engine/characters/specs/*.json,
// and mapped cleanly to Actor's CastSpec so any film can spawn any character by name:
//   import { createActor, CHARACTER_SPECS } from '../../engine/characters';
//   const cast = { chef: createActor('chef'), ines: createActor('blind2_ines') };
import { Actor, CastSpec } from '../cast';
import catalog from './catalog.json';

export type CharacterId =
  | 'blind2_ines'
  | 'blind2_theo'
  | 'blind3_felix'
  | 'blind3_nora'
  | 'blind3_okafor'
  | 'blind4_rosa'
  | 'blind4_sam'
  | 'blind5_lena'
  | 'blind5_mo'
  | 'blind6_bea'
  | 'blind6_otto'
  | 'blind_dot'
  | 'blind_gus'
  | 'boss'
  | 'bouncer'
  | 'br_guy'
  | 'br_lena'
  | 'br_maya'
  | 'br_w1'
  | 'br_w2'
  | 'br_w3'
  | 'br_w4'
  | 'chef'
  | 'docs4_rider'
  | 'dotty'
  | 'engineer'
  | 'farmer'
  | 'greta'
  | 'inspector'
  | 'mara'
  | 'nurse'
  | 'passenger'
  | 'pip'
  | 'postman'
  | 'proof_june'
  | 'proof_ray'
  | 'ruby'
  | 's4_big'
  | 's4_chief'
  | 's4_cook'
  | 's4_diver1'
  | 's4_diver2'
  | 's4_kid'
  | 's4_lt'
  | 's4_navy'
  | 's4_skipper'
  | 's4_smuggler'
  | 's4_wire'
  | 'teen'
  | 'townsperson'
  | 'tycoon'
  | 'walter';

export const CHARACTER_SPECS: Record<CharacterId, CastSpec> = catalog as Record<CharacterId, CastSpec>;

export const CHARACTER_IDS = Object.keys(CHARACTER_SPECS) as CharacterId[];

/** Instantiate any of the 52 library characters as a ready-to-use 2D-rigged Actor (with optional overrides). */
export function createActor(id: CharacterId, overrides?: Partial<CastSpec>): Actor {
  return new Actor({ ...CHARACTER_SPECS[id], ...overrides });
}
