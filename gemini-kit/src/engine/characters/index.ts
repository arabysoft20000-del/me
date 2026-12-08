// Single-source-of-truth 52-character library.
// Directly imports every original JSON file from src/engine/characters/specs/*.json with ZERO fields dropped.
// Actor.draw() renders every field via src/engine/specDraw.ts in the Ricks Clips ink-outline style.
import { Actor, CastSpec } from '../cast';
import { CharacterRawSpec } from '../specDraw';
import spec_00 from './specs/blind2_ines.json';
import spec_01 from './specs/blind2_theo.json';
import spec_02 from './specs/blind3_felix.json';
import spec_03 from './specs/blind3_nora.json';
import spec_04 from './specs/blind3_okafor.json';
import spec_05 from './specs/blind4_rosa.json';
import spec_06 from './specs/blind4_sam.json';
import spec_07 from './specs/blind5_lena.json';
import spec_08 from './specs/blind5_mo.json';
import spec_09 from './specs/blind6_bea.json';
import spec_10 from './specs/blind6_otto.json';
import spec_11 from './specs/blind_dot.json';
import spec_12 from './specs/blind_gus.json';
import spec_13 from './specs/boss.json';
import spec_14 from './specs/bouncer.json';
import spec_15 from './specs/br_guy.json';
import spec_16 from './specs/br_lena.json';
import spec_17 from './specs/br_maya.json';
import spec_18 from './specs/br_w1.json';
import spec_19 from './specs/br_w2.json';
import spec_20 from './specs/br_w3.json';
import spec_21 from './specs/br_w4.json';
import spec_22 from './specs/chef.json';
import spec_23 from './specs/docs4_rider.json';
import spec_24 from './specs/dotty.json';
import spec_25 from './specs/engineer.json';
import spec_26 from './specs/farmer.json';
import spec_27 from './specs/greta.json';
import spec_28 from './specs/inspector.json';
import spec_29 from './specs/mara.json';
import spec_30 from './specs/nurse.json';
import spec_31 from './specs/passenger.json';
import spec_32 from './specs/pip.json';
import spec_33 from './specs/postman.json';
import spec_34 from './specs/proof_june.json';
import spec_35 from './specs/proof_ray.json';
import spec_36 from './specs/ruby.json';
import spec_37 from './specs/s4_big.json';
import spec_38 from './specs/s4_chief.json';
import spec_39 from './specs/s4_cook.json';
import spec_40 from './specs/s4_diver1.json';
import spec_41 from './specs/s4_diver2.json';
import spec_42 from './specs/s4_kid.json';
import spec_43 from './specs/s4_lt.json';
import spec_44 from './specs/s4_navy.json';
import spec_45 from './specs/s4_skipper.json';
import spec_46 from './specs/s4_smuggler.json';
import spec_47 from './specs/s4_wire.json';
import spec_48 from './specs/teen.json';
import spec_49 from './specs/townsperson.json';
import spec_50 from './specs/tycoon.json';
import spec_51 from './specs/walter.json';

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

export const CHARACTER_RAW_SPECS: Record<CharacterId, CharacterRawSpec> = {
  'blind2_ines': spec_00 as unknown as CharacterRawSpec,
  'blind2_theo': spec_01 as unknown as CharacterRawSpec,
  'blind3_felix': spec_02 as unknown as CharacterRawSpec,
  'blind3_nora': spec_03 as unknown as CharacterRawSpec,
  'blind3_okafor': spec_04 as unknown as CharacterRawSpec,
  'blind4_rosa': spec_05 as unknown as CharacterRawSpec,
  'blind4_sam': spec_06 as unknown as CharacterRawSpec,
  'blind5_lena': spec_07 as unknown as CharacterRawSpec,
  'blind5_mo': spec_08 as unknown as CharacterRawSpec,
  'blind6_bea': spec_09 as unknown as CharacterRawSpec,
  'blind6_otto': spec_10 as unknown as CharacterRawSpec,
  'blind_dot': spec_11 as unknown as CharacterRawSpec,
  'blind_gus': spec_12 as unknown as CharacterRawSpec,
  'boss': spec_13 as unknown as CharacterRawSpec,
  'bouncer': spec_14 as unknown as CharacterRawSpec,
  'br_guy': spec_15 as unknown as CharacterRawSpec,
  'br_lena': spec_16 as unknown as CharacterRawSpec,
  'br_maya': spec_17 as unknown as CharacterRawSpec,
  'br_w1': spec_18 as unknown as CharacterRawSpec,
  'br_w2': spec_19 as unknown as CharacterRawSpec,
  'br_w3': spec_20 as unknown as CharacterRawSpec,
  'br_w4': spec_21 as unknown as CharacterRawSpec,
  'chef': spec_22 as unknown as CharacterRawSpec,
  'docs4_rider': spec_23 as unknown as CharacterRawSpec,
  'dotty': spec_24 as unknown as CharacterRawSpec,
  'engineer': spec_25 as unknown as CharacterRawSpec,
  'farmer': spec_26 as unknown as CharacterRawSpec,
  'greta': spec_27 as unknown as CharacterRawSpec,
  'inspector': spec_28 as unknown as CharacterRawSpec,
  'mara': spec_29 as unknown as CharacterRawSpec,
  'nurse': spec_30 as unknown as CharacterRawSpec,
  'passenger': spec_31 as unknown as CharacterRawSpec,
  'pip': spec_32 as unknown as CharacterRawSpec,
  'postman': spec_33 as unknown as CharacterRawSpec,
  'proof_june': spec_34 as unknown as CharacterRawSpec,
  'proof_ray': spec_35 as unknown as CharacterRawSpec,
  'ruby': spec_36 as unknown as CharacterRawSpec,
  's4_big': spec_37 as unknown as CharacterRawSpec,
  's4_chief': spec_38 as unknown as CharacterRawSpec,
  's4_cook': spec_39 as unknown as CharacterRawSpec,
  's4_diver1': spec_40 as unknown as CharacterRawSpec,
  's4_diver2': spec_41 as unknown as CharacterRawSpec,
  's4_kid': spec_42 as unknown as CharacterRawSpec,
  's4_lt': spec_43 as unknown as CharacterRawSpec,
  's4_navy': spec_44 as unknown as CharacterRawSpec,
  's4_skipper': spec_45 as unknown as CharacterRawSpec,
  's4_smuggler': spec_46 as unknown as CharacterRawSpec,
  's4_wire': spec_47 as unknown as CharacterRawSpec,
  'teen': spec_48 as unknown as CharacterRawSpec,
  'townsperson': spec_49 as unknown as CharacterRawSpec,
  'tycoon': spec_50 as unknown as CharacterRawSpec,
  'walter': spec_51 as unknown as CharacterRawSpec,
};

export const CHARACTER_IDS = Object.keys(CHARACTER_RAW_SPECS) as CharacterId[];

/** Create an Actor for any of the 52 characters, drawing EVERY field of its JSON spec faithfully. */
export function createActor(id: CharacterId, overrides?: Partial<CastSpec>): Actor {
  const raw = CHARACTER_RAW_SPECS[id];
  const legLen = Number(raw.limbs?.legLen ?? 1.2);
  const height = Math.round(Math.max(1.22, Math.min(1.78, 1.48 + (legLen - 1.2) * 0.38)) * 100) / 100;
  return new Actor({
    body: '#5a7080',
    shirt: '#f3efe6',
    hat: 'none',
    hatColor: '#363844',
    hair: '#3b2820',
    height,
    blush: true,
    raw,
    ...overrides,
  });
}
