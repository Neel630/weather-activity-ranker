import { ACTIVITIES } from '../types/index.js';

// The Activity enum is generated from ACTIVITIES, so the schema can't drift from the domain.
export const typeDefs = /* GraphQL */ `
  enum Activity {
    ${ACTIVITIES.join('\n    ')}
  }

  type Location {
    id: ID!
    name: String!
    region: String
    country: String
    countryCode: String
    latitude: Float!
    longitude: Float!
    elevationM: Float
    timezone: String!
  }

  "Stored weather facts for one local calendar day (what the scores are computed from)."
  type DayWeather {
    date: String!
    weatherCode: Int
    tempMaxC: Float
    tempMinC: Float
    precipitationMm: Float
    precipitationProbabilityPct: Float
    snowfallCm: Float
    snowDepthM: Float
    windMaxKmh: Float
    gustMaxKmh: Float
    sunshineHours: Float
    swellHeightM: Float
    swellPeriodS: Float
    waveHeightM: Float
  }

  type DayScore {
    date: String!
    "0-100, higher is better."
    score: Int!
    "1 = best day of the week for this activity (ties go to the earlier day)."
    rank: Int!
    "The main reasons behind the score, limiting factors first."
    reasons: [String!]!
  }

  type ActivityRanking {
    activity: Activity!
    "1 = the best activity for this location this week."
    rank: Int!
    "Mean of the daily scores, 0-100."
    weeklyScore: Int!
    bestDay: String
    "Chronological."
    days: [DayScore!]!
  }

  type ActivityRankings {
    location: Location!
    "When the oldest data behind this answer was fetched from Open-Meteo (ISO 8601 UTC)."
    dataAsOf: String!
    "True if the data is older than its TTL or a refresh failed, i.e. we served what we had."
    stale: Boolean!
    "Activities best-first."
    rankings: [ActivityRanking!]!
    weather: [DayWeather!]!
  }

  type Query {
    """
    Rank the next 7 days (local to the place) for each activity.
    countryCode (ISO 3166-1 alpha-2, e.g. "US") disambiguates names like "Springfield".
    """
    activityRankings(city: String!, countryCode: String): ActivityRankings!
  }
`;
