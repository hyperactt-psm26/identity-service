export interface IdentityLookupParams {
  projectId: string;
  userId: string;
}

export interface IdentityLookupResult {
  exists: true;
  projectId: string;
  userId: string;
  mspId: string;
  certificate: string;
  privateKey: string;
  role: string | undefined;
  permissions: string[];
  userName: string | undefined;
}

export interface IdentityAttributesResult {
  exists: true;
  projectId: string;
  userId: string;
  role: string | undefined;
  permissions: string[];
  userName: string | undefined;
}
