/** Mirrors the backend ProfileRequest DTO. */
export interface ProfileRequest {
  name: string;
}

/** Mirrors the backend ProfileResponse DTO. `name` is null until it has been set. */
export interface ProfileResponse {
  name: string | null;
  updatedAt: string | null;
}

/** Same limit as the backend (`@Size(max = 50)`). */
export const PROFILE_NAME_MAX_LENGTH = 50;
