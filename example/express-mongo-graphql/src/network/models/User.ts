import 'reflect-metadata'
import { Field, ID, ObjectType } from 'type-graphql'

@ObjectType()
class User {
  @Field(() => ID)
  id!: number

  @Field(() => String)
  lastName!: string

  @Field(() => String)
  name!: string

  @Field(() => String, { nullable: true })
  createdAt?: string

  @Field(() => String, { nullable: true })
  updatedAt?: string
}

export { User }
