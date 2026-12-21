import type { CategoryId } from '../types';

interface OptionThumbnailProps {
  categoryId: CategoryId;
  optionId: string;
  activeHairColorId?: string;
  isSelected?: boolean;
}

const HAIR_PALETTES: Record<string, { main: string; shade: string; shine: string }> = {
  cobalt_blue: { main: '#0055D4', shade: '#003285', shine: '#60A5FA' },
  marigold_gold: { main: '#E59A00', shade: '#A16207', shine: '#FDE047' },
  signal_crimson: { main: '#BE123C', shade: '#7F1D1D', shine: '#FB7185' },
  mint_circuit: { main: '#0F766E', shade: '#115E59', shine: '#5EEAD4' },
  chalk_silver: { main: '#CBD5E1', shade: '#64748B', shine: '#FFFFFF' },
  midnight_plum: { main: '#5B21B6', shade: '#2E1065', shine: '#A78BFA' },
};

export function OptionThumbnail({
  categoryId,
  optionId,
  activeHairColorId = 'cobalt_blue',
  isSelected = false,
}: OptionThumbnailProps) {
  const activeHair = HAIR_PALETTES[activeHairColorId] ?? HAIR_PALETTES.cobalt_blue;
  const hairSwatch = HAIR_PALETTES[optionId] ?? activeHair;

  const renderArtwork = () => {
    switch (categoryId) {
      case 'type': {
        switch (optionId) {
          case 'sky_fox':
            return (
              <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
                <polygon points="34,48 22,12 56,34" fill="#0055D4" />
                <polygon points="36,42 30,22 48,36" fill="#FFF1E0" stroke="none" />
                <polygon points="86,48 98,12 64,34" fill="#0055D4" />
                <polygon points="84,42 90,22 72,36" fill="#FFF1E0" stroke="none" />
                <ellipse cx="60" cy="60" rx="30" ry="26" fill="#FFF1E0" />
                <path d="M33 66 Q60 54 87 66 Q84 84 60 86 Q36 84 33 66 Z" fill="#FFFFFF" stroke="none" />
                <circle cx="48" cy="56" r="5" fill="#0B192C" stroke="none" />
                <circle cx="72" cy="56" r="5" fill="#0B192C" stroke="none" />
                <circle cx="46.5" cy="54.5" r="1.8" fill="#FFFFFF" stroke="none" />
                <circle cx="70.5" cy="54.5" r="1.8" fill="#FFFFFF" stroke="none" />
                <polygon points="56,66 64,66 60,71" fill="#0B192C" />
              </g>
            );
          case 'clockwork_bot':
            return (
              <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
                <line x1="60" y1="28" x2="60" y2="14" strokeWidth="4" />
                <circle cx="60" cy="12" r="5.5" fill="#FDE047" />
                <rect x="20" y="46" width="10" height="22" rx="4" fill="#64748B" />
                <rect x="90" y="46" width="10" height="22" rx="4" fill="#64748B" />
                <rect x="28" y="28" width="64" height="56" rx="14" fill="#E2E8F0" />
                <rect x="37" y="39" width="46" height="32" rx="8" fill="#0B192C" />
                <rect x="46" y="49" width="9" height="10" rx="2" fill="#38BDF8" stroke="none" />
                <rect x="65" y="49" width="9" height="10" rx="2" fill="#38BDF8" stroke="none" />
                <line x1="52" y1="64" x2="68" y2="64" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />
              </g>
            );
          case 'cyber_cat':
            return (
              <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
                <polygon points="34,46 26,16 54,34" fill="#0B192C" />
                <polygon points="37,40 33,24 47,34" fill="#F97316" stroke="none" />
                <polygon points="86,46 94,16 66,34" fill="#0B192C" />
                <polygon points="83,40 87,24 73,34" fill="#F97316" stroke="none" />
                <ellipse cx="60" cy="60" rx="30" ry="25" fill="#E0E7FF" />
                <ellipse cx="60" cy="69" rx="17" ry="12" fill="#FFFFFF" stroke="none" />
                <circle cx="48" cy="56" r="5" fill="#0B192C" stroke="none" />
                <circle cx="72" cy="56" r="5" fill="#0B192C" stroke="none" />
                <polygon points="56,64 64,64 60,69" fill="#F97316" stroke="none" />
                <line x1="22" y1="62" x2="36" y2="64" stroke="#0B192C" strokeWidth="2.5" />
                <line x1="84" y1="64" x2="98" y2="62" stroke="#0B192C" strokeWidth="2.5" />
              </g>
            );
          case 'coastal_kid':
            return (
              <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
                <circle cx="29" cy="58" r="6" fill="#F6CFA8" />
                <circle cx="91" cy="58" r="6" fill="#F6CFA8" />
                <ellipse cx="60" cy="56" rx="30" ry="29" fill="#F6CFA8" />
                <path d="M29 48 C30 22 90 22 91 48 C78 36 42 36 29 48 Z" fill="#0284C7" />
                <circle cx="48" cy="56" r="4.5" fill="#0B192C" stroke="none" />
                <circle cx="72" cy="56" r="4.5" fill="#0B192C" stroke="none" />
                <path d="M51 69 Q60 76 69 69" fill="none" stroke="#0B192C" strokeWidth="3" strokeLinecap="round" />
              </g>
            );
          case 'reef_frog':
            return (
              <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
                <circle cx="38" cy="34" r="14" fill="#34D399" />
                <circle cx="82" cy="34" r="14" fill="#34D399" />
                <ellipse cx="60" cy="58" rx="34" ry="26" fill="#34D399" />
                <ellipse cx="60" cy="68" rx="22" ry="12" fill="#ECFDF5" stroke="none" />
                <circle cx="38" cy="34" r="5.5" fill="#0B192C" stroke="none" />
                <circle cx="82" cy="34" r="5.5" fill="#0B192C" stroke="none" />
                <circle cx="36" cy="32" r="2" fill="#FDE047" stroke="none" />
                <circle cx="80" cy="32" r="2" fill="#FDE047" stroke="none" />
                <path d="M46 66 Q60 75 74 66" fill="none" stroke="#0B192C" strokeWidth="3" strokeLinecap="round" />
              </g>
            );
          case 'synth_owl':
          default:
            return (
              <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
                <polygon points="30,44 24,20 48,34" fill="#334155" />
                <polygon points="90,44 96,20 72,34" fill="#334155" />
                <ellipse cx="60" cy="58" rx="31" ry="28" fill="#F1F5F9" />
                <circle cx="48" cy="55" r="14" fill="#FEF3C7" stroke="none" />
                <circle cx="72" cy="55" r="14" fill="#FEF3C7" stroke="none" />
                <circle cx="48" cy="55" r="5" fill="#0B192C" stroke="none" />
                <circle cx="72" cy="55" r="5" fill="#0B192C" stroke="none" />
                <polygon points="54,61 66,61 60,72" fill="#D99000" />
              </g>
            );
        }
      }

      case 'hairstyle': {
        return (
          <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
            {/* Mannequin bust */}
            <circle cx="60" cy="60" r="26" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2.5" />
            {optionId === 'spiky_arcade' && (
              <>
                <path
                  d="M30 56 L18 36 L38 40 L46 18 L62 34 L82 16 L84 40 L102 36 L90 56 C74 44 46 44 30 56 Z"
                  fill={activeHair.main}
                />
                <path d="M50 32 L58 38 L66 29" fill="none" stroke={activeHair.shine} strokeWidth="3" />
              </>
            )}
            {optionId === 'twin_rockets' && (
              <>
                <path d="M32 48 L12 62 L20 74 L12 86 L36 72 Z" fill={activeHair.main} />
                <path d="M88 48 L108 62 L100 74 L108 86 L84 72 Z" fill={activeHair.main} />
                <rect x="28" y="48" width="8" height="12" rx="2" fill="#FDE047" />
                <rect x="84" y="48" width="8" height="12" rx="2" fill="#FDE047" />
                <path d="M32 54 C34 28 86 28 88 54 L76 46 L60 52 L44 46 Z" fill={activeHair.main} />
              </>
            )}
            {optionId === 'wind_bob' && (
              <>
                <path d="M30 54 C26 76 30 88 42 86 L80 84 C94 80 94 64 90 50 Z" fill={activeHair.shade} />
                <path d="M30 56 C32 24 90 24 92 56 C78 44 58 40 36 52 Z" fill={activeHair.main} />
                <path d="M46 38 Q66 32 82 40" fill="none" stroke={activeHair.shine} strokeWidth="3" />
              </>
            )}
            {optionId === 'pixel_wave' && (
              <>
                <path
                  d="M30 56 L30 34 L44 34 L44 24 L78 24 L78 34 L92 34 L92 56 L78 56 L78 48 L66 48 L66 55 L52 55 L52 48 L40 48 L40 56 Z"
                  fill={activeHair.main}
                  strokeLinejoin="miter"
                />
                <rect x="48" y="31" width="22" height="5" fill={activeHair.shine} stroke="none" />
              </>
            )}
            {optionId === 'braided_runner' && (
              <>
                <path d="M80 48 C96 54 102 72 94 90 C84 82 80 68 72 60 Z" fill={activeHair.main} />
                <rect x="86" y="66" width="10" height="5" rx="2" fill="#FDE047" />
                <rect x="88" y="76" width="9" height="5" rx="2" fill="#0055D4" />
                <path d="M32 54 C34 26 86 26 88 54 C74 42 46 42 32 54 Z" fill={activeHair.main} />
              </>
            )}
            {optionId === 'gravity_mohawk' && (
              <>
                <path d="M46 46 L52 14 L64 26 L74 10 L76 46 Z" fill={activeHair.main} />
                <path d="M32 52 Q60 40 88 52" fill="none" stroke={activeHair.main} strokeWidth="10" strokeLinecap="round" />
                <path d="M56 26 L62 34" fill="none" stroke={activeHair.shine} strokeWidth="3" strokeLinecap="round" />
              </>
            )}
          </g>
        );
      }

      case 'hairColor':
        return (
          <g>
            {/* Layered retro color-card hair lock */}
            <rect x="20" y="18" width="80" height="64" rx="10" fill={hairSwatch.shade} stroke="#0B192C" strokeWidth="3.5" />
            <path d="M24 68 Q40 22 96 34 L96 76 Q60 76 24 68 Z" fill={hairSwatch.main} />
            <rect x="34" y="32" width="34" height="10" rx="5" fill={hairSwatch.shine} opacity="0.95" />
            <rect x="72" y="32" width="10" height="10" rx="5" fill={hairSwatch.shine} opacity="0.7" />
            <rect x="34" y="54" width="14" height="14" fill="#FFFFFF" opacity="0.22" />
            <rect x="52" y="54" width="14" height="14" fill="#FFFFFF" opacity="0.14" />
          </g>
        );

      case 'eyes':
        return (
          <g>
            <rect x="14" y="24" width="92" height="52" rx="12" fill="#FFF7ED" stroke="#0B192C" strokeWidth="3" />
            {optionId === 'determined_diamond' && (
              <>
                <rect x="26" y="34" width="22" height="30" rx="9" fill="#FFFFFF" stroke="#0B192C" strokeWidth="3" />
                <rect x="72" y="34" width="22" height="30" rx="9" fill="#FFFFFF" stroke="#0B192C" strokeWidth="3" />
                <ellipse cx="38" cy="49" rx="6" ry="9" fill="#0B192C" />
                <ellipse cx="82" cy="49" rx="6" ry="9" fill="#0B192C" />
                <polygon points="38,41 42,46 38,51 34,46" fill="#0055D4" />
                <polygon points="82,41 86,46 82,51 78,46" fill="#0055D4" />
              </>
            )}
            {optionId === 'retro_visor' && (
              <>
                <rect x="19" y="33" width="82" height="34" rx="10" fill="#0B192C" stroke="#0055D4" strokeWidth="3.5" />
                <rect x="34" y="42" width="12" height="14" fill="#FDE047" />
                <rect x="74" y="42" width="12" height="14" fill="#FDE047" />
                <line x1="26" y1="40" x2="50" y2="38" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
              </>
            )}
            {optionId === 'amber_spark' && (
              <>
                <circle cx="38" cy="50" r="14" fill="#D99000" stroke="#0B192C" strokeWidth="3" />
                <circle cx="82" cy="50" r="14" fill="#D99000" stroke="#0B192C" strokeWidth="3" />
                <circle cx="38" cy="50" r="6" fill="#0B192C" />
                <circle cx="82" cy="50" r="6" fill="#0B192C" />
                <circle cx="33" cy="44" r="3.5" fill="#FEF08A" />
                <circle cx="77" cy="44" r="3.5" fill="#FEF08A" />
              </>
            )}
            {optionId === 'playful_crescent' && (
              <g fill="none" stroke="#0B192C" strokeWidth="5.5" strokeLinecap="round">
                <path d="M26 56 Q38 36 50 56" />
                <path d="M70 56 Q82 36 94 56" />
              </g>
            )}
            {optionId === 'calm_horizon' && (
              <>
                <rect x="26" y="44" width="24" height="15" rx="5" fill="#FFFFFF" stroke="#0B192C" strokeWidth="3" />
                <rect x="70" y="44" width="24" height="15" rx="5" fill="#FFFFFF" stroke="#0B192C" strokeWidth="3" />
                <rect x="35" y="46" width="9" height="10" rx="2" fill="#0B192C" />
                <rect x="75" y="46" width="9" height="10" rx="2" fill="#0B192C" />
                <line x1="22" y1="42" x2="52" y2="42" stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
                <line x1="68" y1="42" x2="98" y2="42" stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
            {optionId === 'starlight_sharp' && (
              <>
                <circle cx="38" cy="50" r="14" fill="#0F7653" stroke="#0B192C" strokeWidth="3" />
                <circle cx="82" cy="50" r="14" fill="#0F7653" stroke="#0B192C" strokeWidth="3" />
                <circle cx="38" cy="51" r="6" fill="#0B192C" />
                <circle cx="82" cy="51" r="6" fill="#0B192C" />
                <circle cx="33" cy="44" r="3.5" fill="#FFFFFF" />
                <circle cx="77" cy="44" r="3.5" fill="#FFFFFF" />
                <circle cx="43" cy="56" r="2" fill="#A7F3D0" />
                <circle cx="87" cy="56" r="2" fill="#A7F3D0" />
              </>
            )}
          </g>
        );

      case 'clothing':
        return (
          <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
            {optionId === 'tracksuit_bomber' && (
              <>
                <path d="M22 30 L38 22 L82 22 L98 30 L102 64 L84 68 L80 44 L80 82 L40 82 L40 44 L36 68 L18 64 Z" fill="#FFFFFF" />
                <rect x="40" y="22" width="40" height="60" fill="#0055D4" />
                <rect x="54" y="22" width="12" height="60" fill="#FFFFFF" stroke="none" />
                <rect x="40" y="72" width="40" height="10" fill="#0B192C" />
              </>
            )}
            {optionId === 'retro_racing' && (
              <>
                <path d="M26 26 L94 26 L100 62 L84 66 L80 42 L80 82 L40 82 L40 42 L36 66 L20 62 Z" fill="#BE123C" />
                <rect x="50" y="26" width="20" height="56" fill="#F8FAFC" stroke="none" />
                <rect x="40" y="54" width="40" height="9" fill="#0B192C" stroke="none" />
                <rect x="44" y="54" width="8" height="9" fill="#FFFFFF" stroke="none" />
                <rect x="60" y="54" width="8" height="9" fill="#FFFFFF" stroke="none" />
              </>
            )}
            {optionId === 'harbor_pilot' && (
              <>
                <path d="M24 26 L96 26 L100 62 L82 66 L80 44 L80 80 L40 80 L40 44 L38 66 L20 62 Z" fill="#1E293B" />
                <polygon points="60,26 44,50 76,50" fill="#E2E8F0" />
                <line x1="42" y1="58" x2="54" y2="58" stroke="#D99000" strokeWidth="4" />
                <line x1="66" y1="58" x2="78" y2="58" stroke="#D99000" strokeWidth="4" />
                <rect x="40" y="70" width="40" height="10" fill="#D99000" />
              </>
            )}
            {optionId === 'arcade_hoodie' && (
              <>
                <path d="M24 28 L42 20 L78 20 L96 28 L100 64 L84 68 L80 44 L80 82 L40 82 L40 44 L36 68 L20 64 Z" fill="#0F766E" />
                <polygon points="44,44 60,58 76,44 76,54 60,68 44,54" fill="#FDE047" stroke="none" />
                <line x1="53" y1="22" x2="53" y2="40" stroke="#FFFFFF" strokeWidth="3" />
                <line x1="67" y1="22" x2="67" y2="40" stroke="#FFFFFF" strokeWidth="3" />
              </>
            )}
            {optionId === 'workshop_overalls' && (
              <>
                <path d="M26 28 L94 28 L98 60 L82 64 L80 42 L80 82 L40 82 L40 42 L38 64 L22 60 Z" fill="#F8FAFC" />
                <path d="M40 28 L52 28 L52 46 L68 46 L68 28 L80 28 L80 82 L40 82 Z" fill="#334155" />
                <circle cx="46" cy="46" r="3.5" fill="#F59E0B" stroke="none" />
                <circle cx="74" cy="46" r="3.5" fill="#F59E0B" stroke="none" />
                <rect x="50" y="56" width="20" height="14" rx="2" fill="#475569" />
              </>
            )}
            {optionId === 'windbreaker_poncho' && (
              <>
                <polygon points="60,18 16,78 104,78" fill="#0284C7" />
                <polygon points="60,18 38,78 82,78" fill="#38BDF8" />
                <line x1="22" y1="70" x2="98" y2="70" stroke="#E0F2FE" strokeWidth="4" />
              </>
            )}
          </g>
        );

      case 'accessories':
        return (
          <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
            {optionId === 'brass_goggles' && (
              <>
                <rect x="16" y="44" width="88" height="12" rx="4" fill="#78350F" />
                <circle cx="42" cy="50" r="18" fill="#D99000" />
                <circle cx="42" cy="50" r="11" fill="#38BDF8" />
                <circle cx="78" cy="50" r="18" fill="#D99000" />
                <circle cx="78" cy="50" r="11" fill="#38BDF8" />
                <rect x="54" y="46" width="12" height="8" rx="2" fill="#D99000" />
                <circle cx="38" cy="46" r="3" fill="#FFFFFF" stroke="none" />
                <circle cx="74" cy="46" r="3" fill="#FFFFFF" stroke="none" />
              </>
            )}
            {optionId === 'ribbon_scarf' && (
              <>
                <path d="M22 52 C44 42 74 42 96 52 L88 78 L72 72 L66 86 L46 66 Z" fill="#BE123C" />
                <rect x="24" y="34" width="72" height="18" rx="9" fill="#E11D48" />
              </>
            )}
            {optionId === 'hover_headphones' && (
              <>
                <path d="M28 56 C26 16 94 16 92 56" fill="none" stroke="#0055D4" strokeWidth="9" />
                <rect x="20" y="46" width="18" height="32" rx="7" fill="#0055D4" />
                <rect x="25" y="54" width="8" height="16" rx="4" fill="#FDE047" stroke="none" />
                <rect x="82" y="46" width="18" height="32" rx="7" fill="#0055D4" />
                <rect x="87" y="54" width="8" height="16" rx="4" fill="#FDE047" stroke="none" />
              </>
            )}
            {optionId === 'messenger_satchel' && (
              <>
                <line x1="22" y1="22" x2="94" y2="66" stroke="#78350F" strokeWidth="7" />
                <rect x="30" y="36" width="60" height="44" rx="8" fill="#92400E" />
                <path d="M30 42 L60 58 L90 42" fill="none" stroke="#78350F" strokeWidth="3.5" />
                <rect x="54" y="52" width="12" height="11" rx="2" fill="#FDE047" />
              </>
            )}
            {optionId === 'utility_wristband' && (
              <>
                <rect x="22" y="40" width="76" height="22" rx="6" fill="#0F7653" />
                <rect x="42" y="32" width="36" height="38" rx="7" fill="#0B192C" />
                <rect x="49" y="42" width="8" height="16" fill="#34D399" stroke="none" />
                <rect x="61" y="48" width="10" height="10" fill="#FDE047" stroke="none" />
              </>
            )}
            {optionId === 'pixel_clip' && (
              <>
                <rect x="40" y="42" width="14" height="14" fill="#FDE047" />
                <rect x="54" y="28" width="14" height="14" fill="#FDE047" />
                <rect x="68" y="42" width="14" height="14" fill="#FDE047" />
                <rect x="54" y="56" width="14" height="14" fill="#FDE047" />
                <rect x="54" y="42" width="14" height="14" fill="#FFFFFF" stroke="none" />
              </>
            )}
          </g>
        );

      case 'abilities':
        return (
          <g strokeLinejoin="round">
            {optionId === 'dash_bounce' && (
              <>
                <path d="M18 58 L54 44 L36 62 L78 44 L64 60 L102 40" fill="none" stroke="#0055D4" strokeWidth="6" strokeLinecap="square" />
                <polygon points="90,32 106,38 94,54" fill="#FDE047" stroke="#0B192C" strokeWidth="2.5" />
                <rect x="20" y="30" width="10" height="10" fill="#60A5FA" />
              </>
            )}
            {optionId === 'soundwave_grapple' && (
              <g fill="none" strokeLinecap="round">
                <circle cx="60" cy="50" r="14" fill="#0055D4" stroke="#0B192C" strokeWidth="3" />
                <circle cx="60" cy="50" r="24" stroke="#0EA5E9" strokeWidth="4" strokeDasharray="10 8" />
                <circle cx="60" cy="50" r="34" stroke="#0055D4" strokeWidth="3" strokeDasharray="8 10" />
              </g>
            )}
            {optionId === 'time_rewind' && (
              <>
                <circle cx="60" cy="50" r="28" fill="#FFFBEB" stroke="#D99000" strokeWidth="5" strokeDasharray="10 6" />
                <polygon points="34,34 48,22 50,42" fill="#D99000" />
                <line x1="60" y1="50" x2="60" y2="34" stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
                <line x1="60" y1="50" x2="72" y2="56" stroke="#0B192C" strokeWidth="4" strokeLinecap="round" />
                <circle cx="60" cy="50" r="4" fill="#0B192C" />
              </>
            )}
            {optionId === 'rhythm_overdrive' && (
              <>
                {[28, 42, 56, 70, 84].map((x, idx) => {
                  const h = [22, 42, 54, 34, 48][idx];
                  return (
                    <rect
                      key={x}
                      x={x}
                      y={76 - h}
                      width="10"
                      height={h}
                      rx="2"
                      fill={idx % 2 === 0 ? '#BE123C' : '#F59E0B'}
                      stroke="#0B192C"
                      strokeWidth="2.5"
                    />
                  );
                })}
              </>
            )}
            {optionId === 'prism_glide' && (
              <>
                <polygon points="60,52 16,24 28,70" fill="#5EEAD4" stroke="#0B192C" strokeWidth="3" />
                <polygon points="60,52 104,24 92,70" fill="#60A5FA" stroke="#0B192C" strokeWidth="3" />
                <polygon points="60,28 46,72 74,72" fill="#FDE047" stroke="#0B192C" strokeWidth="3" />
              </>
            )}
            {optionId === 'magnet_pull' && (
              <>
                <path d="M36 28 L36 52 C36 68 84 68 84 52 L84 28" fill="none" stroke="#BE123C" strokeWidth="14" strokeLinecap="butt" />
                <rect x="29" y="24" width="14" height="10" fill="#CBD5E1" stroke="#0B192C" strokeWidth="2.5" />
                <rect x="77" y="24" width="14" height="10" fill="#CBD5E1" stroke="#0B192C" strokeWidth="2.5" />
                <circle cx="60" cy="34" r="6" fill="#FDE047" stroke="#0B192C" strokeWidth="2.5" />
              </>
            )}
          </g>
        );

      case 'personality':
      default:
        return (
          <g stroke="#0B192C" strokeWidth="3.5" strokeLinejoin="round">
            <circle cx="60" cy="50" r="28" fill="#FEF3C7" />
            {optionId === 'curious_tinkerer' && (
              <>
                <circle cx="50" cy="46" r="3.5" fill="#0B192C" stroke="none" />
                <circle cx="70" cy="46" r="3.5" fill="#0B192C" stroke="none" />
                <path d="M48 60 Q60 66 72 56" fill="none" strokeLinecap="round" />
                <circle cx="84" cy="28" r="8" fill="#0055D4" />
                <text x="84" y="32" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" stroke="none">
                  ?
                </text>
              </>
            )}
            {optionId === 'bold_optimist' && (
              <>
                <circle cx="50" cy="44" r="3.5" fill="#0B192C" stroke="none" />
                <circle cx="70" cy="44" r="3.5" fill="#0B192C" stroke="none" />
                <path d="M46 56 Q60 72 74 56 Z" fill="#BE123C" />
                <line x1="42" y1="36" x2="54" y2="39" strokeWidth="3" strokeLinecap="round" />
                <line x1="78" y1="36" x2="66" y2="39" strokeWidth="3" strokeLinecap="round" />
              </>
            )}
            {optionId === 'cool_strategist' && (
              <>
                <line x1="42" y1="46" x2="56" y2="46" strokeWidth="4" strokeLinecap="round" />
                <line x1="64" y1="46" x2="78" y2="46" strokeWidth="4" strokeLinecap="round" />
                <path d="M50 61 Q62 61 72 56" fill="none" strokeLinecap="round" />
              </>
            )}
            {optionId === 'cheeky_prankster' && (
              <>
                <path d="M44 46 Q49 40 54 46" fill="none" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="70" cy="46" r="3.5" fill="#0B192C" stroke="none" />
                <path d="M46 58 Q62 68 74 54" fill="none" strokeLinecap="round" />
                <circle cx="84" cy="28" r="8" fill="#BE123C" />
                <text x="84" y="32" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" stroke="none">
                  !
                </text>
              </>
            )}
            {optionId === 'loyal_protector' && (
              <>
                <circle cx="50" cy="46" r="3.5" fill="#0B192C" stroke="none" />
                <circle cx="70" cy="46" r="3.5" fill="#0B192C" stroke="none" />
                <path d="M48 60 Q60 66 72 60" fill="none" strokeLinecap="round" />
                <polygon points="84,18 93,22 91,34 84,39 77,34 75,22" fill="#0F7653" stroke="#0B192C" strokeWidth="2.5" />
              </>
            )}
            {optionId === 'dreamy_explorer' && (
              <>
                <circle cx="50" cy="46" r="4.5" fill="#0055D4" stroke="none" />
                <circle cx="70" cy="46" r="4.5" fill="#0055D4" stroke="none" />
                <circle cx="48.5" cy="44.5" r="1.6" fill="#FFFFFF" stroke="none" />
                <circle cx="68.5" cy="44.5" r="1.6" fill="#FFFFFF" stroke="none" />
                <circle cx="60" cy="61" r="4" fill="none" />
                <polygon points="84,18 87,25 94,25 88,29 90,36 84,32 78,36 80,29 74,25 81,25" fill="#FDE047" stroke="#0B192C" strokeWidth="2" />
              </>
            )}
          </g>
        );
    }
  };

  return (
    <div
      className={`relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-[4px] border transition-colors ${
        isSelected
          ? 'border-[#0055D4]/40 bg-[#E6F0FF] pixel-grid-bg'
          : 'border-[#E6ECF4] bg-[#F4F6FA] pixel-grid-bg group-hover:bg-[#EEF4FC]'
      }`}
    >
      <svg
        viewBox="0 0 120 100"
        className="h-[88%] w-auto transition-transform duration-200 group-hover:scale-105"
        aria-hidden="true"
      >
        {renderArtwork()}
      </svg>
    </div>
  );
}
