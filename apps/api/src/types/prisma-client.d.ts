declare module '@prisma/client' {
  export enum UserStatus { ACTIVE = 'ACTIVE', DISABLED = 'DISABLED' }
  export enum UserRole { USER = 'USER', ADMIN = 'ADMIN' }
  export enum ApiKeyStatus { ACTIVE = 'ACTIVE', DISABLED = 'DISABLED' }
  export enum ModelStatus { ACTIVE = 'ACTIVE', DISABLED = 'DISABLED' }
  export enum RequestStatus { SUCCESS = 'SUCCESS', FAILED = 'FAILED' }
}
