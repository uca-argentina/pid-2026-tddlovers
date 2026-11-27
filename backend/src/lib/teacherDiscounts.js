const MAX_PERCENTAGE = 99;

const isIntBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

export function validateDiscountOffer(body) {
  const { discountPercentage } = body ?? {};

  if (!isIntBetween(discountPercentage, 1, MAX_PERCENTAGE)) {
    return {
      message: `Un descuento tiene que ser entre 1% y ${MAX_PERCENTAGE}%.`,
      fields: { discountPercentage: 'invalid' },
    };
  }
  return { value: { discountPercentage } };
}
