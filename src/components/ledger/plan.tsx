import { useId } from "react";
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function Tree({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g
      transform={"translate(" + x + " " + y + ") scale(" + r / 75 + ")"}
      stroke="#798061"
      strokeWidth=".8"
    >
      {seq(3).map((i) => (
        <polygon
          key={i}
          points={seq(88)
            .map((t) => {
              const a = (t * Math.PI) / 44,
                l = 68 + 7 * Math.cos(a * 7 + i) + 6 * Math.sin(a * 3) + 4 * Math.sin(t * 44 + i);
              return [(l * Math.cos(a)).toFixed(2), (l * Math.sin(a)).toFixed(2)].join(",");
            })
            .join(" ")}
          fill={i ? "none" : "#e3e6d5"}
          fillOpacity=".71"
        />
      ))}
      {seq(25).map((i) => (
        <path
          key={i}
          transform={"rotate(" + i * 137.5 + ")"}
          d={"M0 0L" + ((i % 7) - 4) + " 25l-6 10 5 12 -3 " + (i % 16) + "m-2 -20l-8 9 -6 1"}
          fill="none"
          opacity=".65"
        />
      ))}
      <circle r="6" fill="#989b80" />
    </g>
  );
}
export function Plan({ rev, date }: { rev: string; date: string }) {
  const id = useId().replace(/:/g, ""),
    b = rev === "Rev B",
    l = b ? 420 : 480,
    r = b ? 765 : 825,
    st = b ? 785 : 202;
  const marks = [180, l, r, 990],
    label = (x: number, y: number, t: string, size = 13) => (
      <text
        x={x}
        y={y}
        fontSize={size}
        fill="#292b25"
        stroke="none"
        textAnchor="middle"
        letterSpacing=".9"
      >
        {t}
      </text>
    );
  const dim = (x: number, y: number, w: number, t: string) => (
    <g stroke="#595b53" strokeWidth=".8">
      <path
        d={
          "M" +
          x +
          " " +
          y +
          "h" +
          w +
          "m-5 5l10 -10m-5 -6v22M" +
          x +
          " " +
          (y - 11) +
          "v22m-5 -6l10 -10"
        }
      />
      {label(x + w / 2, y - 7, t, 11)}
    </g>
  );
  const couch = (
    <g stroke="#65675b" fill="#fffefa" strokeWidth="1.3">
      <rect x="0" y="0" width="52" height="158" rx="5" />
      {seq(3).map((i) => (
        <rect key={i} x="9" y={6 + i * 49} width="43" height="48" rx="4" />
      ))}
    </g>
  );
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="sheet plan4"
      role="img"
      aria-label={"Mehta ground floor, " + rev}
      viewBox="0 0 1200 750"
      fontFamily="Arial,sans-serif"
    >
      <defs>
        <pattern id={id + "k"} patternUnits="userSpaceOnUse" width="36" height="24">
          <path d="M0 0H36V24H0Z" stroke="#c7c8bf" strokeWidth=".55" fill="#f4f3ed" />
        </pattern>
        <pattern id={id + "g"} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5L5 0" stroke="#adb29c" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="1200" height="750" fill="#fefefa" />
      <g stroke="#92968b" fill="none">
        <rect x="20" y="20" width="1160" height="710" />
        <path d="M20 646H1180M765 646V730M936 646V730M1044 646V730" />
        <path strokeDasharray="14 5 2 5" d="M129 95H1044V606H129Z" />
        <path fill={"url(#" + id + "g)"} d="M131 98H1040V555H994V121H176V558H131Z" />
        <path
          fill={"url(#" + id + "k)"}
          d={"M" + l + " 310H" + r + "V557H" + l + "ZM544 555H678V606H544Z"}
        />
        <path d="M543 573H679M543 587H679M179 295H401M181 301H403M441 311H714M441 305H714M707 124V278M713 124V278" />
        <g stroke="#282925" strokeWidth="9">
          <path d="M180 555V125H232M361 125H500M662 125H825M942 125H990V556H948M894 556H858V522M858 466V305H953M773 305H713V274M713 210V125M180 555H236M422 125V238M422 294V309M990 404H944M892 404H858" />
          <path
            d={
              "M369 555H" +
              l +
              "V515M" +
              l +
              " 355V306H465M688 306H" +
              r +
              "V332M" +
              r +
              " 499V556H859"
            }
          />
        </g>
        <g stroke="#3d4037" strokeWidth="1.6">
          <path d="M231 120H362V130H231ZM500 120H662V130H500ZM826 120H942V130H826ZM236 550H370V560H236ZM235 125H360M501 125H661M827 125H942M236 555H370M465 304H688M465 310H688M540 304V310M615 304V310" />
          <path
            d={"M" + (l - 3) + " 355v160h7V355ZM" + l + " 435h4M" + (r - 3) + " 332v167h6V332"}
          />
          <path d="M948 556V502A54 54 0 0 0 894 556M944 404V352A52 52 0 0 0 892 404M713 210H777A64 64 0 0 1 713 274M422 238H366A56 56 0 0 0 422 294M858 522H914A56 56 0 0 0 858 466" />
          <path d="M185 158H390V132M220 132V158M355 132V158M221 231H352V269H221ZM241 137h40v16h-40zM261 137v16M856 130v55h109v-55M889 132v52M927 132v52M866 311h48v26h-48z" />
          <circle cx="888" cy="324" r="9" />
          <rect x="952" y="315" width="29" height="47" rx="13" />
          <rect x="519" y="193" width="110" height="47" rx="3" />
          {seq(3).map((i) => (
            <g key={i}>
              {[168, 243].map((y) => (
                <rect key={y} x={526 + 34 * i} y={y} width="27" height="21" rx="6" />
              ))}
            </g>
          ))}
          <rect x="759" y="144" width="56" height="32" />
          <rect x="772" y="178" width="26" height="24" rx="4" />
          <g transform={"translate(" + st + " 337)"}>
            <rect width="56" height="150" />
            {seq(10).map((i) => (
              <path key={i} d={"M0 " + (i + 1) * 13.6 + "h56"} />
            ))}
            <path d="M28 141V13l-6 10m6 -10l6 10M-4 77l64 -13" strokeWidth="2" />
          </g>
          <g transform={"translate(" + (b ? 210 : 288) + " 341)"}>
            {couch}
            <rect x="73" y="32" width="41" height="91" rx="4" />
            <circle cx="26" cy="180" r="13" />
          </g>
          <path strokeWidth="5" d={"M" + l + " 555H544M678 555H" + r} />
          {seq(12).map((i) => (
            <path key={i} d={"M" + (r - 6) + " " + (339 + i * 13) + "h11"} />
          ))}
          <path strokeDasharray="5 3" d={"M" + (l + 54) + " 309V553M" + (r - 45) + " 310V553"} />
        </g>
        {seq(8).map((i) => (
          <Tree key={i} x={146 + (i % 2) * 5} y={146 + i * 49} r={25 + (i % 3) * 6} />
        ))}
        {seq(7).map((i) => (
          <Tree key={i} x={1017} y={155 + i * 55} r={26 + (i % 2) * 7} />
        ))}
        <Tree x={511} y={455} r={83} />
        <Tree x={278} y={99} r={49} />
        <Tree x={933} y={104} r={39} />
        {label(298, 205, "KITCHEN")}
        {label(567, 151, b ? "DINING" : "LIVING / DINING")}
        {label(849, 250, "STUDY")}
        {label(920, 390, "WC", 11)}
        {label(b ? 371 : 407, 336, "LIVING")}
        {label(635, 390, "COURT")}
        {label(635, 410, "KOTA STONE", 10)}
        {label(511, 458, "MANGO", 11)}
        {label(920, 443, "FOYER")}
        {label(st + 28, 505, "UP", 10)}
        {label(594, 627, "S O U T H    /    L A N E", 10)}
        {marks.slice(1).map((m, i) => (
          <g key={m}>{dim(marks[i], 77, m - marks[i], String((m - marks[i]) * 20))}</g>
        ))}
        {dim(180, 48, 810, "16 200")}
        <g transform="translate(1082 555) rotate(-90)">
          {dim(0, 0, 430, "8 600")}
          {dim(0, -24, 245, "4 900")}
          {dim(245, -24, 185, "3 700")}
        </g>
        <g transform="translate(1121 99)">
          {label(0, -33, "N")}
          <circle r="22" />
          <path fill="#292b25" d="M0 -20L7 15 0 8 -7 15Z" />
        </g>
        <g stroke="#55574e">
          <path d="M58 582H158V587H58Z M58 582h50v5H58Z" fillRule="evenodd" fill="#3c3d38" />
          {label(58, 575, "0", 10)}
          {label(108, 575, "1", 10)}
          {label(158, 575, "2 m", 10)}
        </g>
      </g>
      <g fill="#23251f">
        <text x="46" y="680" fontSize="19" fontWeight="600">
          Made by Shreeraj Inc.
        </text>
        <text x="46" y="706" fontSize="14">
          Mehta residence / Koregaon Park, Pune
        </text>
        <text x="789" y="680" fontSize="16">
          Ground floor
        </text>
        <text x="789" y="705" fontSize="13">
          {date}
        </text>
        <text x="1070" y="685" fontSize="25">
          A-101
        </text>
        <text x="1070" y="707" fontSize="14">
          {rev}
        </text>
        <text x="728" y="706" textAnchor="end" fontSize="12" letterSpacing="1.6">
          DESIGN REVIEW / MM
        </text>
      </g>
    </svg>
  );
}
