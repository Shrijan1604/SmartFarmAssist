export const recommendCrops = (soilType, season, waterAvailability) => {
  // Simple heuristic-based recommendations — replace with your real model if available
  const recommendations = [];
  if (season === 'monsoon' && waterAvailability === 'high') {
    recommendations.push('Rice');
  }
  if (soilType === 'loamy') recommendations.push('Wheat');
  if (soilType === 'sandy') recommendations.push('Millets');
  if (season === 'winter') recommendations.push('Mustard');
  return recommendations;
};
