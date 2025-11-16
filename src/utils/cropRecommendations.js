export const recommendCrops = (soilType, season, waterAvailability) => {
  // Simple heuristic-based recommendations — replace with your real model if available
  const recommendations = [];
  // Return crop keys (lowercase) so UI can translate via i18n
  if (season === 'monsoon' && waterAvailability === 'high') {
    recommendations.push('rice');
  }
  if (soilType === 'loamy') recommendations.push('wheat');
  if (soilType === 'sandy') recommendations.push('millets');
  if (season === 'winter') recommendations.push('mustard');
  return recommendations;
};
