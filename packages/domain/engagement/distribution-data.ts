/**
 * Distribution data for comparative rankings.
 *
 * Static JSON bundled with the app — no server or live aggregation required.
 * The arrays are starter distributions; replace them with real aggregated
 * play data when that data is available.
 */

import distributionData from "./distribution-data.json"

export interface DistributionData {
  [gameId: string]: {
    [metric: string]: number[]
  }
}

export const DISTRIBUTION_DATA: DistributionData = distributionData
