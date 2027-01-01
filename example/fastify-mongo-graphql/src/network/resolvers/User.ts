import 'reflect-metadata'
import { Arg, Field, InputType, Mutation, Query, Resolver } from 'type-graphql'

import { User } from 'network/models'
import { UserService } from 'services'

@InputType()
class UserInput {
  @Field(() => String)
  lastName!: string

  @Field(() => String)
  name!: string

}

@Resolver(User)
class UserResolver {
  readonly #userService = new UserService()

  @Query(() => User)
  async getById(@Arg('id', () => String) id: string) {
    return this.#userService.getById(id)
  }

  @Mutation(() => User)
  async store(@Arg('user', () => UserInput) user: UserInput) {
    return this.#userService.store(user)
  }

  @Mutation(() => User)
  async update(@Arg('id', () => String) id: string, @Arg('user', () => UserInput) user: UserInput) {
    return this.#userService.update(id, user)
  }

  @Mutation(() => String)
  async deleteById(@Arg('id', () => String) id: string) {
    return this.#userService.deleteById(id)
  }
}

export { UserResolver }
