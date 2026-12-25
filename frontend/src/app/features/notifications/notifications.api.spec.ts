import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiUrl } from '../../core/api';
import { NotificationsApi } from './notifications.api';

function setup() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { api: TestBed.inject(NotificationsApi), backend: TestBed.inject(HttpTestingController) };
}

describe('NotificationsApi', () => {
  it('list: GET me/notifications, with the filters only when given', () => {
    const { api, backend } = setup();
    api.list().subscribe();
    expect(backend.expectOne(apiUrl('me/notifications')).request.method).toBe('GET');
    api.list({ unread: true, page: 2, pageSize: 10 }).subscribe();
    backend.expectOne(apiUrl('me/notifications') + '?unread=true&page=2&pageSize=10');
    backend.verify();
  });

  it('markRead: POST me/notifications/{id}/read', () => {
    const { api, backend } = setup();
    api.markRead('n-1').subscribe();
    expect(backend.expectOne(apiUrl('me/notifications/n-1/read')).request.method).toBe('POST');
    backend.verify();
  });

  it('markAllRead: POST me/notifications/read-all', () => {
    const { api, backend } = setup();
    api.markAllRead().subscribe();
    expect(backend.expectOne(apiUrl('me/notifications/read-all')).request.method).toBe('POST');
    backend.verify();
  });
});
