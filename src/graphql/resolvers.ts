export const resolvers = {
  Query: {
    activity: () => "Favourable activity is outdoor sightseeing!",
    getLocation: () => ({
      id: "1",
      name: "New York",
      latitude: 40.7128,
      longitude: -74.006,
    }),
  },
};
