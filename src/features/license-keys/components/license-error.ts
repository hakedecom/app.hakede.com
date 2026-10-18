const errorKeys: Record<string, string> = {
  'license key already exists': 'keyExists',
  'customer or product not found': 'customerOrProductMissing',
  'product not found': 'customerOrProductMissing',
  'product is not active': 'productNotActive',
  'invalid license key input': 'invalidKeyInput',
  'invalid customer email': 'invalidCustomerEmail',
  'invalid customer phone number': 'invalidCustomerPhone',
  'invalid request body': 'invalidRequestBody',
  'Origin rejected.': 'originRejected',
  'Cross-site request rejected.': 'crossSiteRejected',
  'could not create customer': 'customerCreateFailed',
  'invalid instance name': 'invalidInstanceName'
};

export function licenseErrorMessage(error: Error, t: (key: string) => string): string {
  return t(`pages.licenseKeysPage.${errorKeys[error.message] ?? 'requestFailed'}`);
}
