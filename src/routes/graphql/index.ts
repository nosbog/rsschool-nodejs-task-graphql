import { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { createGqlResponseSchema, gqlResponseSchema } from './schemas.js';
import { buildSchema, graphql } from 'graphql';

const plugin: FastifyPluginAsyncTypebox = async (fastify) => {
  const { prisma } = fastify;

  const schema = buildSchema(`
  type User {
    id: ID!
    name: String!
    balance: Float!
    profile: Profile
    posts: [Post!]!
    userSubscribedTo: [User!]!
    subscribedToUser: [User!]!
  }

  type Profile {
    id: ID!
    isMale: Boolean!
    yearOfBirth: Int!
    userId: ID!
    user: User!
    memberTypeId: String!
    memberType: MemberType!
  }

  type Post {
    id: ID!
    title: String!
    content: String!
    authorId: ID!
    author: User!
  }

  type MemberType {
    id: ID!
    discount: Float!
    postsLimitPerMonth: Int!
  }

  type Query {
    users: [User!]!
     
    user(id: ID!): User
 
    posts: [Post!]!

    post(id: ID!): Post
    
    profiles: [Profile!]!
    
    profile(id: ID!): Profile
    
    memberTypes: [MemberType!]!
    
    memberType(id: ID!): MemberType
  }

  type Mutation {
    createUser(name: String!, balance: Float!): User!
    
    updateUser(id: ID!, name: String, balance: Float): User!
    
    createPost(title: String!, content: String!, authorId: ID!): Post!
     
    updatePost(id: ID!, title: String, content: String): Post!
    
    createProfile(isMale: Boolean!, yearOfBirth: Int!, userId: ID!, memberTypeId: String!): Profile!
    
    updateProfile(id: ID!, isMale: Boolean, yearOfBirth: Int, memberTypeId: String): Profile!
    
    subscribeTo(userId: ID!, authorId: ID!): User!
    
    unsubscribeFrom(userId: ID!, authorId: ID!): User!
  }
`);

  const rootValue = {
    users: () => prisma.user.findMany(),
    user: ({ id }) => prisma.user.findUnique({ where: { id } }),
    posts: () => prisma.post.findMany(),
    post: ({ id }) => prisma.post.findUnique({ where: { id } }),
    profiles: () => prisma.profile.findMany(),
    profile: ({ id }) => prisma.profile.findUnique({ where: { id } }),
    memberTypes: () => prisma.memberType.findMany(),
    memberType: ({ id }) => prisma.memberType.findUnique({ where: { id } }),

    createUser: ({ name, balance }) => prisma.user.create({ data: { name, balance } }),
    updateUser: ({ id, name, balance }) =>
      prisma.user.update({
        where: { id },
        data: { name, balance },
      }),
    createPost: ({ title, content, authorId }) =>
      prisma.post.create({
        data: { title, content, authorId },
      }),
  };

  fastify.route({
    url: '/',
    method: 'POST',
    schema: {
      ...createGqlResponseSchema,
      response: {
        200: gqlResponseSchema,
      },
    },
    async handler(req) {
      const { query, variables } = req.body;

      const result = await graphql({
        schema,
        source: query,
        rootValue,
        variableValues: variables,
        contextValue: { prisma },
      });

      return result;
    },
  });
};

export default plugin;
