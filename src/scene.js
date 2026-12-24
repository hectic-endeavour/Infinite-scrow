// Outermost first: each image sits inside the one above it.
// x, y: where its centre sits in that parent (0 to 1)

const chain = [
    { name: "1", x: 0.905, y: 0.49, width: 0.004 },
    { name: "2", x: 0.449, y: 0.483, width: 0.0004 },
    { name: "3", x: 0.573, y: 0.344, width: 0.0004 },
    { name: "4", x: 0.521, y: 0.32, width: 0.0004 },
    { name: "5", x: 0.63, y: 0.593, width: 0.0004 },
    { name: "6", x: 0.523, y: 0.585, width: 0.0004 },
    { name: "7", x: 0.461, y: 0.523, width: 0.0004 },
    {
      name: "8",
      x: 0.374,
      y: 0.073,
      width: 0.0004,
      children: [
        { name: "nope", x: 0.647, y: 0.716, width: 0.0004 },
        { name: "nope2", x: 0.598, y: 0.632, width: 0.0004 },
        { name: "nope3", x: 0.53, y: 0.242, width: 0.0004 },
      ],
    },
    { name: "9", x: 0.468, y: 0.057, width: 0.0004 },
    { name: "10", x: 0.54352, y: 0.64537, width: 0.0004 },
    { name: "11", x: 0.34761, y: 0.94684, width: 0.0004 },
    { name: "12", x: 0.39743, y: 0.52358, width: 0.0004 },
    { name: "13", x: 0.54543, y: 0.55328, width: 0.0004 },
    { name: "14", x: 0.32757, y: 0.43215, width: 0.0004 },
    { name: "15", x: 0.38861, y: 0.70388, width: 0.0004 },
    { name: "16", x: 0.58764, y: 0.26087, width: 0.0004 },
]

for (let i = chain.length - 1; i > 0; i--) {
  chain[i - 1].children = [...(chain[i - 1].children ?? []), chain[i]];
}

export const scene = { name: "main", children: [chain[0]] };