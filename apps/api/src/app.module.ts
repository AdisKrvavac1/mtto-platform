import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { IpThrottlerGuard, SecurityController } from './security';
import { Db } from './db';
import { FileStore } from './storage';
import { BackupScheduler } from './backup';
import { AuditService } from './audit';
import { AuditController } from './audit.controller';
import { UsersController } from './users.controller';
import { TenantController } from './tenant';
import { DocumentsController } from './documents.controller';
import { SectorsController, PublicSectorsController } from './sectors';
import { PublicRegistriesController, RegistriesController } from './registries.controller';
import { CasesController, PublicCasesController } from './cases.controller';
import { PostScheduler, PostsController, PreviewController } from './posts.controller';
import { MailScheduler } from './mail';
import { StorageMigrator } from './storage-migrate';
import { HealthController } from './health.controller';
import { GeoController } from './geo.controller';
import { AuthController, AuthGuard, PlatformGuard, SessionGuard } from './auth';
import { PublicController } from './public.controller';
import { AdminController } from './admin.controller';
import { MttoImporter } from './importer';
import { AdminRiskController, RiskController, RiskService } from './risk';
import { SourceHub } from './sources';
import { AdminSearchController, SearchController, SearchIndexer } from './search';
import { LifeEventsController, PublicLifeEventsController } from './life-events.controller';
import { PublicSiteBlocksController, SiteBlocksController } from './site-blocks';
import { OpenDataController } from './open-data';
import { PushController, PushScheduler } from './push';
import { CategorizationController, CategorizationScheduler } from './categorization';
import { ChecklistsController, MarketController, PublicChecklistsController } from './trade';
import { PermitExpiryScheduler, ProtectedAreasAdminController, ProtectedAreasController } from './environment';
import { ConsultationsAdminController, PublicConsultationsController } from './consultations';
import { InspectionResultsController } from './inspection';
import { CalendarController } from './calendar';
import { DeadlineDigest, NotificationsController } from './notify';
import { OverviewController } from './overview';
import { IntegrationsController } from './integrations';
import { GroupsController, MeController, NoticesController, StaffController } from './staff';
import { AlbumsAdminController, PublicAlbumsController } from './albums';
import { PrivacyAdminController, PrivacyController, RetentionScheduler } from './privacy';
import { IncidentScheduler, IncidentsAdminController, PublicSecurityReportsController } from './incidents';
import { DigestScheduler, SubscriptionsAdminController, SubscriptionsController } from './subscriptions';
import { TransparencyController } from './transparency.controller';
import { CallsController, PublicCallsController } from './calls.controller';
import { AdminAirController, AirController, AirService } from './air';
import { PlatformAdminBootstrap, PlatformController } from './platform';
import { PublicTransportController, TransportController } from './transport';
import { FeatureGuard } from './catalog';
import { MaintenanceGuard } from './maintenance';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET (najmanje 32 znaka) mora biti postavljen');
}

@Module({
  imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]), JwtModule.register({ global: true, secret: secret || 'dev-only-secret-dev-only-secret-0000', signOptions: { expiresIn: '8h' } })],
  controllers: [PlatformController, PublicTransportController, TransportController, OverviewController, IntegrationsController, CalendarController, NotificationsController, MeController, StaffController, GroupsController, NoticesController, CasesController, PublicCasesController, RegistriesController, PublicRegistriesController, SectorsController, DocumentsController, PostsController, PreviewController, TenantController, AuditController, UsersController, SecurityController, HealthController, GeoController, AuthController, PublicController, AdminController, RiskController, AdminRiskController, AirController, AdminAirController, CallsController, PublicCallsController, SearchController, AdminSearchController, PublicLifeEventsController, LifeEventsController, TransparencyController, PublicSiteBlocksController, SiteBlocksController, SubscriptionsController, SubscriptionsAdminController, OpenDataController, PrivacyController, PrivacyAdminController, PublicSecurityReportsController, IncidentsAdminController, PushController, CategorizationController, PublicChecklistsController, ChecklistsController, MarketController, ProtectedAreasController, ProtectedAreasAdminController, PublicConsultationsController, ConsultationsAdminController, InspectionResultsController, PublicSectorsController, PublicAlbumsController, AlbumsAdminController],
  providers: [{ provide: APP_GUARD, useClass: IpThrottlerGuard }, { provide: APP_GUARD, useClass: MaintenanceGuard }, { provide: APP_GUARD, useClass: FeatureGuard }, DeadlineDigest, Db, FileStore, AuditService, BackupScheduler, StorageMigrator, PostScheduler, MailScheduler, DigestScheduler, RetentionScheduler, IncidentScheduler, PushScheduler, CategorizationScheduler, PermitExpiryScheduler, AuthGuard, SessionGuard, PlatformGuard, PlatformAdminBootstrap, MttoImporter, SourceHub, AirService, RiskService, SearchIndexer],
})
export class AppModule {}
