export type User = {
    username: string;
    email: string;
    authorities: string[];
};

export type NewUser = {
  username: string;
  email: string;
  password: string;
  matchingPassword: string;
};
export type UpdateUser = {
  username: string;
  email: string;
  oldPassword?: string;
  newPassword?: string;
  newMatchingPassword?: string;
};
