export const typeDefs = /* GraphQL */ `
  type Query {
    """
    Rank activity.
    """
    activity: String!
    getLocation: Location!
  }

  type Location {
    id: ID!
    name: String!
    latitude: Float!
    longitude: Float!
  }
`;
