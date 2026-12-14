export interface AdminProfile {
  firstName: string
  lastName: string
  email: string
  phoneNumber: string | null
  profileImageUrl: string | null
  /** As the API sends it, such as "super_admin" */
  role: string | null
  accountId: string | null
  createdAt: string | null
  passwordLastUpdated: string | null
}
