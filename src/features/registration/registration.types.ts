import { IKeyValueAttribute } from "fabric-ca-client";

export interface RegisterUserBody {
  userId: string;
  userName?: string;
  affiliation?: string;
  role?: string;
  permissions?: string[];
  attributes?: IKeyValueAttribute[];
}

export interface RegisterUserParams {
  projectId: string;
}

export interface RegisterAndEnrollParams {
  projectId: string;
  userId: string;
  userName?: string;
  affiliation?: string;
  role?: string;
  permissions?: string[];
  extraAttributes?: IKeyValueAttribute[];
}

export interface RegisterAndEnrollResult {
  projectId: string;
  userId: string;
  alreadyEnrolled: boolean;
  secret?: string;
}
