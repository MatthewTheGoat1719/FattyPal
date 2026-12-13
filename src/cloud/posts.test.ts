import { describe, expect, it } from 'vitest'
import { pickPost } from './posts'

const post = (name: string, for_all: boolean, created_at: string) => ({ name, for_all, created_at })
const posts = [post('allen oud', true, '1'), post('voor jou', false, '2'), post('allen nieuw', true, '3')]

describe('pickPost', () => {
  it('toont een persoonlijk bericht vóór dat voor iedereen', () => {
    expect(pickPost(posts, false)?.name).toBe('voor jou')
  })

  it('toont anders het nieuwste voor iedereen', () => {
    expect(pickPost(posts.filter((p) => p.for_all), false)?.name).toBe('allen nieuw')
    expect(pickPost(posts, true)?.name).toBe('allen nieuw')
    expect(pickPost([], false)).toBeUndefined()
  })
})
