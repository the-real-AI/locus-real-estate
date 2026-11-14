import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Listing, ListingRequest, PagedResponse } from '../models/listing';
import { District } from '../models/district';

@Injectable({ providedIn: 'root' })
export class ListingApi {
  constructor(private http: HttpClient) {}

  getPage(page = 1, pageSize = 6, sort = 'new', districtId?: number, maxPrice?: number): Observable<PagedResponse<Listing>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString())
      .set('sort', sort);

    if (districtId) params = params.set('districtId', districtId.toString());
    if (maxPrice) params = params.set('maxPrice', maxPrice.toString());

    return this.http.get<PagedResponse<Listing>>(`${environment.apiUrl}/api/listings`, { params });
  }

  getById(id: number): Observable<Listing> {
    return this.http.get<Listing>(`${environment.apiUrl}/api/listings/${id}`);
  }

  create(req: ListingRequest): Observable<Listing> {
    return this.http.post<Listing>(`${environment.apiUrl}/api/listings`, req);
  }

  update(id: number, req: ListingRequest): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/api/listings/${id}`, req);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/api/listings/${id}`);
  }

  uploadPhoto(id: number, file: File): Observable<{ url: string }> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<{ url: string }>(`${environment.apiUrl}/api/listings/${id}/photo`, fd);
  }

  getDistricts(): Observable<District[]> {
    return this.http.get<District[]>(`${environment.apiUrl}/api/districts`);
  }
}
