export const deactivateUserSchema = {
  params: {
    type: "object",
    required: ["projectId", "userId"],
    properties: {
      projectId: { type: "string", minLength: 1 },
      userId: { type: "string", minLength: 1 },
    },
  },
  body: {
    type: "object",
    required: ["operation"],
    properties: {
      operation: { type: "string", enum: ["REVOKE", "DELETE"] },
      reason: {
        type: "string",
        enum: [
          "unspecified",
          "keycompromise",
          "cacompromise",
          "affiliationchanged",
          "superseded",
          "cessationofoperation",
          "certificatehold",
          "removefromcrl",
        ],
      },
      generateCrl: { type: "boolean" },
    },
  },
};

export const reissueUserSchema = {
  params: {
    type: "object",
    required: ["projectId", "userId"],
    properties: {
      projectId: { type: "string", minLength: 1 },
      userId: { type: "string", minLength: 1 },
    },
  },
  body: {
    type: "object",
    properties: {
      userName: { type: "string" },
      role: { type: "string" },
      permissions: { type: "array", items: { type: "string" } },
    },
  },
};

export const updatePermissionsSchema = {
  params: {
    type: "object",
    required: ["projectId", "userId"],
    properties: {
      projectId: { type: "string", minLength: 1 },
      userId: { type: "string", minLength: 1 },
    },
  },
  body: {
    type: "object",
    required: ["permissions"],
    properties: {
      permissions: { type: "array", items: { type: "string" } },
    },
  },
};
