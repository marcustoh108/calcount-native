/**
 * Where the app's health, diet and exercise figures come from. Shown on the Sources screen
 * (app/sources.tsx), which every health number in the app links to (App Store guideline 1.4.1).
 * Keep each "used for" line in step with the numbers in lib/health and lib/tips.
 */
export interface HealthSource {
  title: string;
  publisher: string;
  url: string;
}

export interface HealthSourceGroup {
  topic: string;
  usedFor: string;
  sources: HealthSource[];
}

export const HEALTH_SOURCE_GROUPS: HealthSourceGroup[] = [
  {
    topic: "BMI and healthy weight",
    usedFor: "BMI bands (healthy range 18.5–24.9) and ideal weight range on the Personal tab.",
    sources: [
      {
        title: "A healthy lifestyle – WHO recommendations",
        publisher: "World Health Organization",
        url: "https://www.who.int/europe/news-room/fact-sheets/item/a-healthy-lifestyle---who-recommendations",
      },
    ],
  },
  {
    topic: "Daily calorie target",
    usedFor:
      "Resting energy uses the Mifflin-St Jeor equation; your target adjusts it for your goal (about 500 kcal less to lose weight, 300 kcal more to gain).",
    sources: [
      {
        title: "A new predictive equation for resting energy expenditure in healthy individuals (Mifflin et al., 1990)",
        publisher: "American Journal of Clinical Nutrition, via PubMed",
        url: "https://pubmed.ncbi.nlm.nih.gov/2305711/",
      },
      {
        title: "Dietary Guidelines for Americans",
        publisher: "U.S. Departments of Agriculture and Health and Human Services",
        url: "https://www.dietaryguidelines.gov/",
      },
    ],
  },
  {
    topic: "Exercise and activity",
    usedFor: "Calories burned by exercise (MET values) and the 150 minutes a week activity goal.",
    sources: [
      {
        title: "Compendium of Physical Activities",
        publisher: "Arizona State University and partners",
        url: "https://pacompendium.com/",
      },
      {
        title: "Physical activity fact sheet",
        publisher: "World Health Organization",
        url: "https://www.who.int/news-room/fact-sheets/detail/physical-activity",
      },
    ],
  },
  {
    topic: "Sodium and blood pressure",
    usedFor: "Sodium flags for high blood pressure, and the daily sodium guide.",
    sources: [
      {
        title: "Sodium reduction fact sheet",
        publisher: "World Health Organization",
        url: "https://www.who.int/news-room/fact-sheets/detail/sodium-reduction",
      },
      {
        title: "Sodium in your diet",
        publisher: "U.S. Food and Drug Administration",
        url: "https://www.fda.gov/food/nutrition-education-resources-materials/sodium-your-diet",
      },
      {
        title: "DASH eating plan",
        publisher: "National Heart, Lung, and Blood Institute (NIH)",
        url: "https://www.nhlbi.nih.gov/education/dash-eating-plan",
      },
    ],
  },
  {
    topic: "Sugar, diabetes and prediabetes",
    usedFor: "Sugar, carbohydrate and fiber flags, and the 36 g daily sugar guide.",
    sources: [
      {
        title: "Added sugars",
        publisher: "American Heart Association",
        url: "https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sugar/added-sugars",
      },
      {
        title: "Guideline: sugars intake for adults and children",
        publisher: "World Health Organization",
        url: "https://www.who.int/publications/i/item/9789241549028",
      },
      {
        title: "Diabetes diet, eating, and physical activity",
        publisher: "National Institute of Diabetes and Digestive and Kidney Diseases (NIH)",
        url: "https://www.niddk.nih.gov/health-information/diabetes/overview/diet-eating-physical-activity",
      },
    ],
  },
  {
    topic: "Saturated fat and cholesterol",
    usedFor: "Saturated fat and cholesterol flags, and the 20 g daily saturated fat guide.",
    sources: [
      {
        title: "Saturated fat",
        publisher: "American Heart Association",
        url: "https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/fats/saturated-fats",
      },
      {
        title: "Daily Value on the Nutrition and Supplement Facts labels",
        publisher: "U.S. Food and Drug Administration",
        url: "https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels",
      },
      {
        title: "Blood cholesterol",
        publisher: "National Heart, Lung, and Blood Institute (NIH)",
        url: "https://www.nhlbi.nih.gov/health/blood-cholesterol",
      },
    ],
  },
  {
    topic: "Kidney disease",
    usedFor: "Potassium and sodium flags for kidney disease, and the 2,500 mg daily potassium guide.",
    sources: [
      {
        title: "Eating and nutrition for chronic kidney disease",
        publisher: "National Institute of Diabetes and Digestive and Kidney Diseases (NIH)",
        url: "https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/eating-nutrition",
      },
    ],
  },
  {
    topic: "Gout",
    usedFor: "Flags for high-purine foods (organ meats, some seafood) and alcohol.",
    sources: [
      {
        title: "Gout",
        publisher: "NHS (UK National Health Service)",
        url: "https://www.nhs.uk/conditions/gout/",
      },
      {
        title: "2020 American College of Rheumatology guideline for the management of gout",
        publisher: "Arthritis Care & Research, via PubMed",
        url: "https://pubmed.ncbi.nlm.nih.gov/32391934/",
      },
    ],
  },
  {
    topic: "Celiac disease and food allergies",
    usedFor: "Gluten flags for celiac disease, and allergen flags for the allergies you add.",
    sources: [
      {
        title: "Eating, diet, and nutrition for celiac disease",
        publisher: "National Institute of Diabetes and Digestive and Kidney Diseases (NIH)",
        url: "https://www.niddk.nih.gov/health-information/digestive-diseases/celiac-disease/eating-diet-nutrition",
      },
      {
        title: "Food allergies",
        publisher: "U.S. Food and Drug Administration",
        url: "https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies",
      },
    ],
  },
  {
    topic: "Movement and recovery tips",
    usedFor: "Warm-up, activity and minor sprain (RICE) tips on the Overview tab.",
    sources: [
      {
        title: "Exercise",
        publisher: "NHS (UK National Health Service)",
        url: "https://www.nhs.uk/live-well/exercise/",
      },
      {
        title: "Sprains and strains",
        publisher: "NHS (UK National Health Service)",
        url: "https://www.nhs.uk/conditions/sprains-and-strains/",
      },
    ],
  },
  {
    topic: "Food nutrition data",
    usedFor:
      "Nutrition facts for scanned barcodes. Photo scans are AI estimates of the food and portion, so they can be wrong.",
    sources: [
      {
        title: "Open Food Facts",
        publisher: "Open Food Facts (open food products database)",
        url: "https://world.openfoodfacts.org/",
      },
    ],
  },
];

export const SOURCES_DISCLAIMER =
  "YumBalance gives general information, not medical advice. Its figures are estimates based on the sources below. Always follow your doctor's or dietitian's advice, especially if you have a health condition.";
