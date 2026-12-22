import { packItem } from './shared.mjs';

function character(id, name, description, tags, role, rig) {
  return packItem('character', id, name, description, `character profile lantern-bay cast ${tags}`,
    { id, name, role, rig });
}

// Four supporting players for the Lantern Bay / Gilded Spoon venue stories.
// Each combines a published rig base with a wardrobe slot combination that no
// existing starter character uses. These do not overlap the Moose Crossing
// universe owned by another workstream.
export const stagedCharacters = [
  character('juniper-osei', 'Juniper Osei',
    'Pastry chef with a stopwatch, a piping bag and zero patience for a soggy bottom.',
    'pastry chef kitchen dessert gilded-spoon', 'Pastry chef',
    { base: 'rigchar_003_plussize_academic', fullBody: true, clothing: { outfit: 'outfit_exp_apron_work_outfit_athletic' } }),
  character('bram-tallisker', 'Bram Tallisker',
    'Bandleader and licensed officiant who conducts vows in three-four time.',
    'bandleader officiant banquet music gilded-spoon', 'Bandleader',
    { base: 'rigchar_2001_tall_robot_service_butler', fullBody: true }),
  character('coral-higgins', 'Coral Higgins',
    'Banquet florist and tablescape stylist who treats every centerpiece like a headline.',
    'florist stylist banquet flowers gilded-spoon', 'Florist',
    { base: 'rigchar_2103_stocky_monster_bog_witch', fullBody: true, clothing: { outfit: 'outfit_exp_apron_work_outfit_athletic' } }),
  character('suki-tanaka', 'Suki Tanaka',
    'Maître d’ and seating captain who can defuse a wedding seating chart with one raised eyebrow.',
    'maitre-d host seating banquet gilded-spoon', 'Maître d’',
    { base: 'rigchar_002_athletic_tailored', fullBody: true, clothing: { outfit: 'outfit_canvas_overalls_average' } })
];
