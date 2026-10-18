'use client';

export const ORGANIZATION_SWITCH_REQUEST = 'hakede:organization-switch-request';

export interface OrganizationSwitchRequestDetail {
  organizationId: string;
  organizationName: string;
  handled: boolean;
  resolve: () => void;
  reject: (error: Error) => void;
}

export function requestOrganizationSwitch(organizationId: string, organizationName: string) {
  return new Promise<void>((resolve, reject) => {
    const detail: OrganizationSwitchRequestDetail = {
      organizationId,
      organizationName,
      handled: false,
      resolve,
      reject
    };

    window.dispatchEvent(
      new CustomEvent<OrganizationSwitchRequestDetail>(ORGANIZATION_SWITCH_REQUEST, { detail })
    );

    if (!detail.handled) {
      reject(new Error('ORGANIZATION_SWITCH_HANDLER_UNAVAILABLE'));
    }
  });
}
