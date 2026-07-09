export const registerUserSchema = {
  params: {
    type: "object",
    required: ["projectId"],
    properties: {
      projectId: { type: "string", minLength: 1 },
    },
  },
  body: {
    type: "object",
    required: ["userId"],
    properties: {
      userId: { type: "string", minLength: 1 },
      userName: { type: "string" },
      affiliation: { type: "string" },
      role: { type: "string" },
      permissions: { type: "array", items: { type: "string" } },
      attributes: {
        type: "array",
        items: {
          type: "object",
          required: ["name", "value"],
          properties: {
            name: { type: "string" },
            value: { type: "string" },
            ecert: { type: "boolean" },
          },
        },
      },
    },
  },
};
