/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */

export type Franchise = {
    id?: number;
    owner?: string;
    leadMapId?: number | null;
};

export type CreateFranchiseRequest = {
    owner?: string | null;
};
