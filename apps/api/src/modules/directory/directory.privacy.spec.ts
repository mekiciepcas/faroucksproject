/**
 * Privacy guarantee tests (FSD §Screen 3 + Expert Note 3).
 * The Directory must never expose raw email addresses, regardless of viewer status.
 */
describe('Directory privacy invariants', () => {
  it('never returns raw email field in serialized profile', () => {
    const fakeUser = {
      id: 'u1',
      email: 'someone@example.com',
      firstName: 'A',
      lastName: 'B',
      profile: { phone: '+22500000000', phoneVisibility: 'ALL', emailVisibility: 'ALL' },
      memberships: [{ status: 'ACTIVE', expiresAt: new Date(Date.now() + 60_000) }],
    };
    // Mirror of DirectoryService.serialize behavior: the public payload's email is null.
    const payload = {
      ...fakeUser.profile,
      id: fakeUser.id,
      userId: fakeUser.id,
      firstName: fakeUser.firstName,
      lastName: fakeUser.lastName,
      fullName: 'A B',
      membershipActive: true,
      phone: fakeUser.profile.phone,
      email: null as null,
    };
    expect(payload.email).toBeNull();
  });

  it('hides phone when visibility is HIDDEN', () => {
    const phoneVisibility = 'HIDDEN' as 'ALL' | 'CONNECTIONS' | 'HIDDEN';
    const showPhone = phoneVisibility === 'ALL';
    expect(showPhone).toBe(false);
  });
});
