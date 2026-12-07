import type { StudyDoc } from "./types";

/**
 * Built-in sample study document. Original synthetic text written for StudyBridge AI
 * (no third-party copyright). Each entry is one "page".
 */
export const SAMPLE_TITLE = "Photosynthesis and Cellular Respiration (Study Notes)";

export const SAMPLE_PAGES: string[] = [
  `Photosynthesis and Cellular Respiration: Study Notes for Secondary Biology

1. Why these processes matter
Every living cell needs energy to grow, repair itself and reproduce. Plants, algae and some bacteria capture energy from sunlight and store it in sugar molecules. This process is called photosynthesis. Almost all living things, including plants themselves, then release the stored energy from sugar through a process called cellular respiration. Together, these two processes form an energy cycle that connects the Sun, plants, animals and the atmosphere.

Organisms that make their own food are called autotrophs (producers). Organisms that must eat other organisms to obtain energy are called heterotrophs (consumers). Humans are heterotrophs: the energy in our food originally came from sunlight captured by plants.`,

  `2. Photosynthesis: the overall equation
Photosynthesis takes place mainly in the leaves of green plants, inside organelles called chloroplasts. The overall word equation is:

carbon dioxide + water --(light energy, chlorophyll)--> glucose + oxygen

The balanced chemical equation is: 6CO2 + 6H2O -> C6H12O6 + 6O2.

Carbon dioxide enters the leaf from the air through tiny pores called stomata (singular: stoma). Water is absorbed by the roots and carried to the leaves through xylem vessels. Oxygen is released as a by-product and leaves through the stomata. The glucose produced can be used immediately for respiration, converted into starch for storage, or used to build cellulose for cell walls.

Chlorophyll is the green pigment found in chloroplasts. It absorbs mainly red and blue light and reflects green light, which is why leaves look green.`,

  `3. The two stages of photosynthesis
Stage 1: Light-dependent reactions. These happen in the thylakoid membranes of the chloroplast. Light energy absorbed by chlorophyll is used to split water molecules (photolysis). This releases oxygen gas and produces two energy-carrying molecules: ATP and NADPH.

Stage 2: Light-independent reactions (the Calvin cycle). These happen in the stroma, the fluid around the thylakoids. The ATP and NADPH from stage 1 are used to fix carbon dioxide into glucose. An enzyme called RuBisCO helps attach carbon dioxide to an existing five-carbon molecule. Although this stage does not use light directly, it depends on the products of the light-dependent reactions, so it usually stops in the dark.

4. Factors that affect the rate of photosynthesis
Light intensity: more light increases the rate until another factor becomes limiting.
Carbon dioxide concentration: more CO2 increases the rate up to a point.
Temperature: enzymes work fastest at an optimum temperature (often around 25-35 °C for many plants); very high temperatures denature enzymes and the rate falls.
The factor that is in shortest supply and holds the rate back is called the limiting factor.`,

  `5. Cellular respiration
Cellular respiration releases energy from glucose so that cells can use it. The energy is stored in a molecule called ATP (adenosine triphosphate), often described as the energy currency of the cell.

Aerobic respiration uses oxygen and happens mainly in the mitochondria:
glucose + oxygen -> carbon dioxide + water (+ energy as ATP)
C6H12O6 + 6O2 -> 6CO2 + 6H2O + energy

Aerobic respiration releases a large amount of energy, about 36-38 ATP molecules for each glucose molecule.

Anaerobic respiration happens when oxygen is not available. In human muscles during hard exercise, glucose is converted into lactic acid, releasing only about 2 ATP per glucose. Lactic acid build-up causes muscle fatigue and creates an "oxygen debt" that is repaid by breathing heavily after exercise. In yeast, anaerobic respiration (fermentation) produces ethanol and carbon dioxide; this is used in baking and brewing.`,

  `6. Comparing photosynthesis and respiration
Photosynthesis stores energy; respiration releases energy.
Photosynthesis uses carbon dioxide and water; respiration produces carbon dioxide and water.
Photosynthesis produces glucose and oxygen; respiration uses glucose and oxygen.
Photosynthesis occurs only in cells with chloroplasts and only when light is available; respiration occurs in all living cells, day and night.

A common misconception is that plants photosynthesise instead of respiring. In fact, plants respire all the time. During the day the rate of photosynthesis is usually higher than the rate of respiration, so plants release more oxygen than they use. At night, plants only respire and release carbon dioxide.

7. Quick revision checklist
- Write both word equations from memory.
- Name the organelle for each process (chloroplast, mitochondrion).
- Explain what a limiting factor is with one example.
- Compare aerobic and anaerobic respiration (oxygen needed, products, ATP yield).
- Explain why leaves are green.`,
];

export function buildSampleDoc(): StudyDoc {
  const chunks = SAMPLE_PAGES.map((text, i) => ({ id: `c${i + 1}`, label: `Page ${i + 1}`, text }));
  return {
    id: "sample-photosynthesis",
    name: SAMPLE_TITLE,
    kind: "sample",
    size: SAMPLE_PAGES.join("\n").length,
    addedAt: 0,
    charCount: SAMPLE_PAGES.join("\n").length,
    chunks,
  };
}
