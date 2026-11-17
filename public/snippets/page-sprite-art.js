// Reference-based redraws; earlier atlases are retained alongside revisions.
// Rows: source left, top, right, bottom, virtual foot/body anchor x and y.
// CSS palette styling preserves every approved pose, including the rounded crouch.
export const BIRD_PALETTES=[
 {name:'Lime',filter:'none'},
 {name:'Sky blue',filter:'hue-rotate(125deg) saturate(.8)'},
 {name:'Lilac',filter:'hue-rotate(215deg) saturate(.7)'},
 {name:'Yellow',filter:'hue-rotate(-25deg) saturate(1.25) brightness(1.08)'},
 {name:'Pebble grey',filter:'hue-rotate(125deg) saturate(.12) brightness(.86)'}
];
export const RESIDENT_ART={
 "cat": {
  "file": "page-slugcat-softened.png",
  "scale": 0.154472,
  // Only sitting, blinking and looking up use the subtly trimmed haunch.
  "frameOverrides": {
   "0": {"file":"page-slugcat-sitting-trim-v2.png","frame":[38,161,298,423,251,410]},
   "1": {"file":"page-slugcat-sitting-trim-v2.png","frame":[343,161,600,423,552,410]},
   "2": {"file":"page-slugcat-sitting-trim-v2.png","frame":[639,160,879,423,834,410]}
  },
  "walk": {
   "file": "page-slugcat-walk.png",
   "scale": 0.12,
   // Eight contact/passing poses, anchored at the face and shared floor.
   "frames": [
    [30,147,415,346,370,341],
    [473,147,859,345,814,340],
    [916,147,1302,344,1257,339],
    [1360,147,1746,346,1701,341],
    [30,591,415,789,370,784],
    [473,591,859,790,814,785],
    [916,591,1302,789,1257,784],
    [1360,591,1746,789,1701,784]
   ]
  },
  "climb": {
   "file": "page-climber-aligned-paws-v12.png",
   // Match the walking/standing head size, not differently oriented body bounds.
   "scale": .135,
   // Preserve the approved thin contour; resolution follows walking's shared
   // one-pass renderer rather than a separate coarse grid / palette threshold.
   "outlineInset": .42,
   "wallWrap": 6.25,
   // Only exposed far-paw tips need wall masking. Hidden limbs stay hidden;
   // never force four visible paws into a side-view pose.
   "farPawSeeds": [
    [],[],[],[[1661,148]],
    [[330,593]],[[773,592]],[],[]
   ],
   // Walking-based head/back redraw with the approved hidden-root leg arrangement.
   // Source anchors register the mitten tips against the wall; allow full forepaws.
   // Re-register vertically at the larger scale to preserve the forepaw contact.
   // Keep the common origin: never stretch or procedurally redraw it.
   "frames": [
    [80,10,360,435,298,252],
    [524,10,804,435,742,252],
    [968,10,1248,435,1186,252],
    [1412,10,1692,435,1630,252],
    [80,450,360,880,298,696],
    [524,450,804,880,742,696],
    [968,450,1248,880,1186,696],
    [1412,450,1692,880,1630,696]
   ]
  },
  "frames": [
   [
    38,
    161,
    298,
    423,
    251,
    410
   ],
   [
    343,
    161,
    600,
    423,
    552,
    410
   ],
   [
    639,
    160,
    879,
    423,
    834,
    410
   ],
   [
    930,
    265,
    1219,
    423,
    1186,
    410
   ],
   [
    28,
    592,
    316,
    765,
    275,
    752
   ],
   [
    334,
    590,
    626,
    766,
    588,
    754
   ],
   [
    636,
    551,
    951,
    740,
    895,
    715
   ],
   [
    1026,
    539,
    1229,
    765,
    1118,
    739
   ],
   [
    89,
    811,
    248,
    1183,
    129,
    1062
   ],
   [
    424,
    815,
    562,
    1178,
    435,
    1065
   ],
   [
    674,
    879,
    900,
    1151,
    803,
    1095
   ],
   [
    967,
    990,
    1197,
    1150,
    1067,
    1136
   ]
  ]
 },
 "bird": {
  "file": "page-forest-flits-simple.png",
  "scale": 0.07428571428571429,
  "frames": [
   [
    38,
    139,
    342,
    505,
    208,
    496
   ],
   [
    424,
    145,
    736,
    505,
    594,
    496
   ],
   [
    787,
    139,
    1096,
    505,
    961,
    496
   ],
   [
    1176,
    241,
    1514,
    515,
    1326,
    506
   ],
   [
    38,
    564,
    366,
    936,
    235,
    950
   ],
   [
    399,
    623,
    811,
    936,
    605,
    948
   ],
   [
    795,
    614,
    1146,
    938,
    967,
    953
   ],
   [
    1154,
    602,
    1523,
    936,
    1334,
    942
   ]
  ],
  "clips": {
   "5": [
    [
     399,
     623
    ],
    [
     811,
     623
    ],
    [
     811,
     818
    ],
    [
     784,
     818
    ],
    [
     784,
     936
    ],
    [
     399,
     936
    ]
   ],
   "6": [
    [
     820,
     614
    ],
    [
     1146,
     614
    ],
    [
     1146,
     938
    ],
    [
     795,
     938
    ],
    [
     795,
     818
    ],
    [
     820,
     818
    ]
   ]
  },
  "frameOverrides": {
   "3": {
    "file": "page-flit-crouch.png",
    "frame": [
     1196,
     231,
     1481,
     516,
     1348,
     507
    ]
   }
  }
 }
};
