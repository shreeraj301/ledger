import { useId } from "react";
import type { Drawing, DrawingVersion } from "@/lib/ledger/types";
import { formatDay } from "@/lib/ledger/format";

const each = (n: number, fn: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{fn(i)}</g>);
function label(
  x: number,
  y: number,
  s: string,
  size = 14,
  align: "middle" | "start" | "end" = "middle",
) {
  return (
    <text
      x={x}
      y={y}
      fill="#30332f"
      fontSize={size}
      stroke="none"
      letterSpacing=".55"
      textAnchor={align}
    >
      {s}
    </text>
  );
}
function dim(x: number, y: number, width: number, value: string) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#777b71" strokeWidth=".85">
      <path d={`M0 -11V13M-6 6L6 -6M0 0h${width}m0 -11V13m-6 -7l12 -12`} />
      {label(width / 2, -6, value, 12)}
    </g>
  );
}
function tree(x: number, y: number, r: number) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 50})`} stroke="#80866c" strokeWidth=".8">
      <circle r="46" fill="#ecefdf" />
      {each(19, (i) => (
        <path
          transform={"rotate(" + i * 137.51 + ")"}
          d={`M0 0l-2 16 6 9 -5 ${17 + (i % 7)}q-13 6 -18 -5l4 -12m19 0l10 5`}
        />
      ))}
      <circle r="4" fill="#686951" />
    </g>
  );
}
export function Folio({ d, v }: { d: Drawing; v: DrawingVersion }) {
  const uid = "h" + useId().replace(/[^a-zA-Z0-9]/g, ""),
    pat = (name: string) => "url(#" + uid + name + ")";
  const me = d.projectId === "mehta",
    iy = d.projectId === "iyer",
    sh = d.projectId === "shah",
    go = d.projectId === "fernandes";
  const ink = sh ? "#995a42" : go ? "#607565" : iy ? "#8b6947" : "#677244";
  const no = d.sheet,
    plan = no.startsWith("A-10") || no === "L-01" || no === "E-01",
    upper = no === "A-102",
    initial = v.label === "Rev A";
  const site = me
    ? "Mehta residence   /   Pune"
    : iy
      ? "Iyer apartment   /   Bengaluru"
      : sh
        ? "Shah house   /   Ahmedabad"
        : "Fernandes villa   /   Assagao";
  const w = me ? 16200 : iy ? 10800 : sh ? 12000 : 14400,
    h = me ? 8600 : iy ? 6500 : sh ? 8100 : 7800;
  const scale = sh ? 0.054 : me ? 0.05 : iy ? 0.071 : 0.055,
    px = (1200 - w * scale) / 2,
    py = (646 - h * scale) / 2;
  const room = (x: number, y: number, t: string) => label(x, y, t, 13);
  const table = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`} fill="#fafaf4">
      <rect width="118" height="56" rx={iy ? 27 : 4} />
      {each(3, (i) => (
        <>
          <rect x={7 + i * 37} y="-24" width="28" height="21" rx="7" />
          <rect x={7 + i * 37} y="59" width="28" height="21" rx="7" />
        </>
      ))}
    </g>
  );
  const bed = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0H112V125H0ZM0 41H112M0 52H112L96 41M-32 1H0V31H-32ZM112 1H144V31H112Z" />
      {each(2, (i) => (
        <rect x={6 + i * 53} y="6" width="46" height="27" rx="6" />
      ))}
    </g>
  );
  const stair = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="67" height="158" />
      {each(11, (i) => (
        <path d={"M0 " + (i * 13 + 8) + "h67"} />
      ))}
      <path d="M34 150V13l-6 10m6 -10l6 10M-4 87l75 -17" />
    </g>
  );
  const glazing = (x: number, y: number, n: number, height: number, space = 62) => (
    <g transform={`translate(${x} ${y})`}>
      {each(n, (i) => (
        <>
          <rect x={i * space} width={space} height={height} fill="#e8ebe6" />
          <rect x={i * space + 4} y="5" width={space - 8} height={height - 10} />
          <path opacity=".5" d={`M${i * space + 12} 39l16 -21m-13 29l10 -13`} />
        </>
      ))}
    </g>
  );
  const battens = (x: number, y: number, n: number, height: number) => (
    <g stroke="#674e35" fill="#d6bd98">
      {each(n, (i) => (
        <rect x={x + i * 10} y={y} width="4.8" height={height} />
      ))}
    </g>
  );
  const brick = (x: number, y: number, n: number, m: number) => (
    <g transform={`translate(${x} ${y})`} fill={pat("brick")}>
      <rect width={n * 30} height={m * 25} />
      {each(m, (j) =>
        each(n, (i) => (
          <rect
            x={i * 30 + 7}
            y={j * 25 + 5}
            width="11"
            height="14"
            strokeWidth=".8"
            fill="#725140"
          />
        )),
      )}
    </g>
  );
  const roof = (x: number, y: number, width: number, rise: number) => (
    <g transform={`translate(${x} ${y})`}>
      <path
        strokeWidth="4"
        fill={pat("tile")}
        d={`M0 0l${width / 2} -${rise} ${width / 2} ${rise}Z`}
      />
      <path
        d={`M25 0L${width / 2} -${rise - 13} ${width - 25} 0 M0 10H${width} M${width / 2} -${rise}V10`}
      />
    </g>
  );
  function floor() {
    const garden = no === "L-01";
    return (
      <g transform={`translate(${px} ${py})`}>
        {dim(0, -30, w * scale, w.toLocaleString("en-IN"))}
        <g transform={`translate(-36 ${h * scale}) rotate(-90)`}>
          {dim(0, 0, h * scale, h.toLocaleString("en-IN"))}
        </g>
        <rect width={w * scale} height={h * scale} strokeWidth="7" fill="#fffef8" />
        {me && (
          <>
            {garden ? (
              <>
                <rect width="810" height="430" fill={pat("stone")} />
                <path strokeWidth="6" d="M0 430H240V180H585V430H810M0 180H240M585 180H810" />
                <path fill="#f9f7ec" d="M0 0H810V430H585V180H240V430H0Z" />
                <rect x="264" y="235" width="146" height="146" fill="#d4ddc6" />
                {tree(337, 308, 96)}
                {room(410, 90, "HOUSE")}
                {room(492, 285, "KOTA")}
                {room(492, 306, "PAVING")}
                <path strokeDasharray="5 3" d="M247 187H578V423H247Z" />
              </>
            ) : (
              <>
                <rect x="240" y="180" width="345" height="250" fill={pat("hatch")} />
                <path
                  strokeWidth="7"
                  d="M240 430V180H585V430M240 180V0M585 180V0M240 360H0M675 180H810"
                />
                {bed(65, 40)}
                {bed(638, 24)}
                {stair(604, 208)}
                {tree(330, 330, 71)}
                {room(433, 253, "OPEN TO COURT")}
                {room(411, 102, "FAMILY LOUNGE")}
                {room(722, 277, "LANDING")}
                {room(120, 256, "BEDROOM")}
              </>
            )}
          </>
        )}
        {iy && (
          <>
            <path
              strokeWidth="7"
              d="M475 0V140M475 202V288M475 350V462M475 232H766M0 207H200M256 207H338V0M338 272V460"
            />
            <path d="M475 140h-62a62 62 0 0 0 62 62M475 288h-62a62 62 0 0 0 62 62M200 207v-56a56 56 0 0 1 56 56M12 16H319V75H12ZM17 269H79V418H17ZM112 298H149V389H112ZM704 264H750V430H704Z" />
            {table(194, 290)}
            {bed(568, 31)}
            {bed(537, 261)}
            {room(171, 119, "KITCHEN")}
            {room(122, 244, "LOUNGE")}
            {room(253, 405, "DINING")}
            {room(409, 399, "ENTRY")}
            {room(620, 191, "MAIN SUITE")}
            {room(614, 421, "GUEST ROOM")}
            {no === "E-01" && (
              <g stroke={ink} strokeWidth="2">
                <path
                  strokeDasharray="5 3"
                  d="M26 26H440V433H26ZM502 28H736V206H502ZM502 253H736V434H502Z"
                />
                {each(4, (j) =>
                  each(6, (i) => (
                    <g transform={`translate(${55 + 126 * i} ${50 + j * 118})`}>
                      <circle r="10" fill="#fff1bf" />
                      <path d="M-7 -7L7 7M7 -7L-7 7" />
                    </g>
                  )),
                )}
                <circle cx="254" cy="318" r="23" />
              </g>
            )}
          </>
        )}
        {sh && (
          <>
            <rect x="251" y="134" width="174" height="186" fill={pat(upper ? "hatch" : "stone")} />
            <path
              strokeWidth="7"
              d="M0 232H151V438M425 0V134H251V0M425 134V320H251V134M425 320V438M425 240H648"
            />
            {stair(38, 251)}
            {tree(334, 222, 65)}
            {upper ? (
              <>
                {bed(63, 28)}
                {bed(486, 48)}
                {room(286, 379, "BRIDGE")}
                {room(534, 359, "BALCONY")}
                <path strokeWidth="4" d="M428 309H646" />
              </>
            ) : (
              <>
                {table(76, 83)}
                {room(133, 178, "DINING")}
                {room(318, 375, "ENTRY")}
                {room(524, 181, "LOUNGE")}
                {room(530, 343, "STUDY")}
                <path d="M462 20H623V77H462ZM492 95H588V131H492ZM205 40H386V84H205Z" />
              </>
            )}
            <path strokeDasharray="5 4" d="M11 423H145M264 145H415V310H264Z" />
          </>
        )}
        {go && (
          <>
            {upper ? (
              <>
                <rect width="792" height="429" fill={pat("tile")} />
                <path
                  strokeWidth="4"
                  d="M0 0L170 170H622L792 0M0 340L170 170M622 170L792 340M0 340H792"
                />
                {room(395, 144, "RIDGE")}
                {room(400, 390, "VERANDA ROOF")}
              </>
            ) : (
              <>
                <path
                  strokeWidth="7"
                  d="M0 332H126M192 332H354M440 332H605M670 332H792M247 0V252M247 308V332M523 0V208M523 271V332M0 140H245M525 120H792"
                />
                {bed(74, 161)}
                {table(320, 150)}
                {each(7, (i) => (
                  <rect x={6 + i * 126} y="397" width="23" height="23" fill="#875949" />
                ))}
                <path d="M191 332V267A65 65 0 0 0 126 332M670 332V267A65 65 0 0 0 605 332M542 144H770V306H722V188H542Z" />
                {room(120, 315, "SUITE")}
                {room(374, 270, "HALL")}
                {room(624, 250, "KITCHEN")}
                {room(390, 377, "VERANDA")}
              </>
            )}
            {garden && (
              <>
                {tree(44, 35, 88)}
                {tree(718, 67, 98)}
                {tree(484, 39, 62)}
                {each(8, (i) => (
                  <rect
                    x={80 + i * 80}
                    y={436 + (i % 2) * 10}
                    width="65"
                    height="20"
                    fill="#dfdac4"
                  />
                ))}
                <path strokeDasharray="6 4" d="M-48 -35H841V480H-48Z" />
              </>
            )}
          </>
        )}
        <g transform="translate(0 0)" strokeWidth=".85" strokeDasharray="13 4 2 4" opacity=".55">
          {each(4, (i) => (
            <path d={`M${(i * w * scale) / 3} -16v${h * scale + 49}`} />
          ))}
        </g>
      </g>
    );
  }
  function facade() {
    const isStair = (me && no === "A-301") || (sh && no === "A-302"),
      detail = me && no === "ID-04",
      high = sh || me;
    const line = (s: string) => <path strokeWidth="6" d={s} />;
    return (
      <>
        {each(4, (i) => (
          <>
            <path
              d={`M${180 + i * 280} 115V565`}
              strokeDasharray="10 5 2 5"
              strokeWidth=".8"
              stroke="#9f9f90"
            />
            <circle cx={180 + i * 280} cy="100" r="14" />
            {label(180 + i * 280, 104, "ABCD"[i], 12)}
          </>
        ))}
        <path fill={pat("hatch")} d="M120 538H1080V558H120Z" />
        {no === "A-201" && (
          <>
            {me && (
              <>
                {line("M180 538V311H720V129H1020V538M720 311V538")}
                <rect x="730" y="140" width="278" height="390" fill="#e6e2d7" />
                {glazing(201, 335, 7, 200)}
                {glazing(754, 325, 3, 210)}
                {battens(740, 148, 26, 147)}
                {line("M150 311H911M700 125H1045")}
                <rect x="158" y="454" width="306" height="83" fill="#e0ded0" />
                {tree(486, 288, 106)}
                <path d="M474 538L482 313M490 538L493 307" />
                {dim(180, 592, 840, "16 200")}
              </>
            )}
            {sh && (
              <>
                <rect x="180" y="122" width="840" height="415" fill={pat("brick")} />
                {brick(180, 130, 9, 16)}
                <rect x="463" y="155" width="525" height="140" fill="#ddd0be" />
                {glazing(500, 167, 7, 121)}
                <rect x="540" y="331" width="373" height="204" fill="#e1cdb2" />
                {battens(670, 333, 13, 200)}
                {line("M452 307H1020M180 120H1020")}
                {dim(180, 586, 840, "12 000")}
              </>
            )}
            {go && (
              <>
                {roof(135, 288, 930, 150)}
                {glazing(206, 309, 4, 220)}
                {glazing(548, 309, 7, 220)}
                {each(7, (i) => (
                  <rect x={172 + i * 137} y="296" width="34" height="242" fill={pat("laterite")} />
                ))}
                {line("M135 288H1065M176 526H1028")}
                {dim(176, 592, 822, "14 400")}
              </>
            )}
          </>
        )}
        {isStair && (
          <>
            {sh ? brick(180, 132, 27, 16) : battens(200, 143, 77, 381)}
            <path fill="#fffdf9" d="M228 536L765 178H1018V537Z" />
            {line("M161 536H1040M749 176H1020M243 537L755 179")}
            {each(18, (i) => (
              <rect x={228 + i * 29} y={521 - i * 20} width="36" height="7" fill="#ad8f6d" />
            ))}
            <path
              strokeWidth="3"
              d="M228 427L740 73H998M243 421V526M403 309V415M560 198V302M736 77V180M988 72V168"
            />
            {dim(228, 585, 522, me ? "18 × 280" : "18 × 270")}
            {label(794, 465, me ? "TEAK   /   OPEN RISER" : "CONCRETE   /   TIMBER")}
          </>
        )}
        {me && no === "A-302" && (
          <>
            {line("M165 537H1036M182 537V320H433V537M769 537V129H1020V537M772 325H1020")}
            {glazing(195, 330, 4, 200, 56)}
            {battens(797, 144, 20, 158)}
            {glazing(790, 344, 4, 189, 53)}
            {tree(588, 265, 143)}
            <path strokeWidth="6" d="M583 537l10 -210 -38 -90m38 90l54 -76" />
            {dim(433, 586, 336, "6 900")}
            {label(599, 493, "COURT")}
          </>
        )}
        {sh && no === "A-202" && (
          <>
            <rect x="180" y="145" width="840" height="388" fill={pat("brick")} />
            {glazing(209, 165, 9, 343, 85)}
            <rect x="184" y="388" width="833" height="148" fill={pat("brick")} />
            {tree(868, 344, 47)}
            {tree(945, 355, 36)}
            {line("M155 137H1040M165 537H1035")}
            {dim(180, 590, 840, "5 400")}
          </>
        )}
        {sh && no === "A-301" && (
          <>
            {line("M180 535V128H515V322H180M755 535V128H1020V535M755 322H1020")}
            {table(260, 420)}
            {tree(624, 268, 111)}
            <path strokeWidth="7" d="M623 535L630 291" />
            {battens(765, 143, 24, 168)}
            {glazing(769, 332, 4, 200, 59)}
            {label(341, 375, "DINING")}
            {dim(515, 587, 240, "3 200")}
          </>
        )}
        {sh && no === "A-401" && (
          <>
            <g transform="translate(180 140) scale(2.3)">{brick(0, 0, 7, 6)}</g>
            <path d="M480 257H784L813 230" />
            {label(831, 230, "OPEN JOINT", 14, "start")}
            {dim(180, 587, 483, "7 MODULES")}
          </>
        )}
        {go && no === "A-301" && (
          <>
            {roof(145, 328, 910, 201)}
            {line("M205 537V330H995V537M211 330L600 140L990 330M600 140V330")}
            {glazing(403, 332, 6, 203)}
            {battens(222, 343, 14, 190)}
            {dim(205, 590, 790, "7 800")}
          </>
        )}
        {go && no === "A-401" && (
          <>
            <rect x="370" y="127" width="157" height="410" fill={pat("laterite")} />
            <rect x="527" y="373" width="430" height="164" fill={pat("laterite")} />
            <rect x="527" y="355" width="441" height="18" fill="#b59770" />
            {dim(370, 580, 157, "450")}
            {label(773, 335, "TIMBER SEAT")}
            <path d="M410 228H681l25 -24" />
            {label(718, 203, "LATERITE", 14, "start")}
          </>
        )}
        {go && no === "A-402" && (
          <>
            <rect x="286" y="119" width="628" height="419" fill="#cbd4c2" />
            {each(4, (i) => (
              <g transform={"translate(" + (293 + i * 154) + " 132)"}>
                <rect width="151" height="391" />
                {each(26, (j) => (
                  <rect x="14" y={14 + j * 14} width="122" height="9" fill="#829688" />
                ))}
              </g>
            ))}
            {dim(286, 583, 628, "1 800")}
          </>
        )}
        {detail && (
          <>
            <rect
              x="180"
              y="169"
              width="840"
              height="369"
              fill={initial ? "#faf8ed" : pat("stone")}
            />
            {glazing(312, 237, 6, 73, 95)}
            {each(8, (i) => (
              <rect
                x={180 + i * 105}
                y="384"
                width="105"
                height="154"
                fill={initial ? "#e6d8bd" : "#cdb493"}
              />
            ))}
            <rect
              x={initial ? 407 : 306}
              y="401"
              width={initial ? 386 : 588}
              height="136"
              fill={initial ? "#dfc9a8" : "#c6a787"}
            />
            <path strokeWidth="7" d={initial ? "M393 402H807" : "M292 402H908"} />
            <path stroke="#a48849" strokeWidth="5" d="M622 399V361a16 16 0 0 1 32 0v10" />
            {dim(initial ? 407 : 306, 585, initial ? 386 : 588, initial ? "1 800" : "2 700")}
          </>
        )}
        {iy && no === "ID-02" && (
          <>
            {battens(180, 141, 83, 391)}
            <rect x="320" y="251" width="347" height="173" fill="#444842" />
            <rect x="770" y="226" width="214" height="310" fill="#fbfaf4" />
            {each(5, (i) => (
              <rect x={197 + i * 109} y="450" width="109" height="68" fill="#c7af91" />
            ))}
            {dim(180, 590, 840, "5 400")}
          </>
        )}
        {iy && no === "ID-03" && (
          <>
            <rect x="180" y="220" width="840" height="217" fill="#efe3cf" />
            {each(4, (i) => (
              <rect x={190 + i * 205} y="246" width="200" height="178" />
            ))}
            <rect x="601" y="246" width="199" height="178" fill="#c6ac85" />
            <path strokeWidth="6" d="M187 237H1011M602 335H799" />
            {dim(180, 482, 840, "3 200")}
            {label(693, 319, "OPEN")}
          </>
        )}
        {iy && no === "ID-08" && (
          <>
            {each(6, (i) => (
              <g transform={"translate(" + (219 + i * 127) + " 129)"}>
                <rect width="127" height="408" fill="#d7bd96" />
                <rect x="10" y="15" width="105" height="374" fill={pat("cane")} />
                <path strokeWidth="4" d={i % 2 ? "M7 190v65" : "M120 190v65"} />
              </g>
            ))}
            {dim(219, 583, 762, "3 600")}
          </>
        )}
        {iy && no === "ID-01" && (
          <>
            <circle cx="560" cy="261" r="112" fill="#e2e6db" strokeWidth="6" />
            {each(4, (i) => (
              <rect x={275 + i * 151} y="402" width="151" height="91" fill="#cead82" />
            ))}
            {battens(900, 119, 9, 412)}
            {dim(275, 585, 604, "2 100")}
          </>
        )}
        {(no === "ID-06" || no === "ID-07" || (!iy && no === "ID-01")) && (
          <>
            {iy && no === "ID-06" ? (
              <>
                {battens(180, 275, 62, 254)}
                {glazing(812, 161, 2, 368, 91)}
              </>
            ) : go ? (
              <>
                {roof(151, 299, 890, 146)}
                {glazing(210, 310, 6, 226, 112)}
              </>
            ) : sh ? (
              <>{glazing(180, 152, 6, 386, 140)}</>
            ) : (
              <>
                <rect x="812" y="220" width="190" height="294" fill="#c3a37d" />
                <path d="M907 220V514M827 513v25M990 513v25" />
                {glazing(214, 200, 3, 182)}
              </>
            )}
            <g transform={sh ? "translate(365 373)" : "translate(312 373)"} fill="#faf7ec">
              <rect width="460" height="132" rx="11" />
              {each(sh ? 3 : 2, (i) => (
                <rect
                  x={8 + i * (sh ? 149 : 224)}
                  y="7"
                  width={sh ? 145 : 214}
                  height="64"
                  rx="14"
                />
              ))}
              <rect y="74" width="460" height="55" rx="5" />
              <path strokeWidth="7" d="M16 129v35M444 129v35" />
            </g>
            {dim(sh ? 365 : 312, 586, 460, sh ? "2 700" : go ? "1 800" : "1 650")}
          </>
        )}
        {no === "ID-05" && (
          <>
            {glazing(222, 168, 4, 204, 112)}
            {each(5, (i) => (
              <rect x="712" y={150 + i * 77} width="246" height="77" fill="#e7dac3" />
            ))}
            {line("M212 538V395H711V538")}
            {dim(212, 585, 499, "1 800")}
          </>
        )}
        <g transform="translate(1090 538) rotate(-90)">
          {dim(
            0,
            0,
            high && !no.startsWith("ID") ? 411 : 375,
            high && !no.startsWith("ID") ? "LEVELS" : "",
          )}
        </g>
      </>
    );
  }
  return (
    <svg
      className="sheet plan4"
      viewBox="0 0 1200 750"
      role="img"
      aria-label={d.title + " " + v.label}
      fontFamily="Arial,sans-serif"
    >
      <defs>
        {["hatch", "stone", "brick", "laterite", "tile", "cane"].map((name, i) => (
          <pattern
            id={uid + name}
            key={name}
            width={[7, 61, 30, 68, 17, 7][i]}
            height={[7, 32, 18, 50, 22, 7][i]}
            patternUnits="userSpaceOnUse"
          >
            <rect
              width="100%"
              height="100%"
              fill={["#f4f3ed", "#ebeae2", "#e2c4ab", "#dab49a", "#e7ccaf", "#eee3c9"][i]}
            />
            <path
              stroke={["#bbbdad", "#bbb9a7", "#a86a4c", "#a77056", "#b77e5d", "#b5966e"][i]}
              fill="none"
              strokeWidth=".8"
              d={
                [
                  "M0 7L7 0",
                  "M0 0V32H61",
                  "M0 0V9H30M15 9V18H0",
                  "M0 0V25H68M34 25V50H0",
                  "M0 0V22H17M4 0V22",
                  "M0 0L7 7M0 7L7 0",
                ][i]
              }
            />
          </pattern>
        ))}
      </defs>
      <rect width="1200" height="750" fill="#fffef9" />
      <g stroke="#404239" strokeWidth="1.45" fill="none">
        <path stroke="#999989" d="M20 20H1180V730H20ZM20 646H1180M724 646V730M977 646V730" />
        {plan ? floor() : facade()}
        {plan && (
          <g transform="translate(1103 106)">
            <circle r="23" />
            <path d="M0 -23L7 14 0 8 -7 14Z" fill={ink} />
            {label(0, -34, "N")}
          </g>
        )}
      </g>
      {label(51, 681, "Made by Shreeraj Inc.", 19, "start")}
      {label(51, 705, site, 14, "start")}
      {label(695, 705, "DESIGN REVIEW   /   MM", 12, "end")}
      {label(747, 681, d.title, 16, "start")}
      {label(747, 705, formatDay(v.uploadedAt), 13, "start")}
      {label(1000, 686, d.sheet, 24, "start")}
      {label(1000, 709, v.label, 14, "start")}
    </svg>
  );
}
