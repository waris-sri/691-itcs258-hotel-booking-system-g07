import { HttpException, Logger } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let response: { status: jest.Mock; json: jest.Mock };
  let host: any;
  let errorLog: jest.SpyInstance;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    host = {
      switchToHttp: () => ({
        getRequest: () => ({ url: '/bookings' }),
        getResponse: () => response,
      }),
    };
    errorLog = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps a Supabase connection failure to 503', () => {
    filter.catch(
      { code: 'P1001', message: "Can't reach database server at db.example" },
      host
    );

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 503,
      message: 'Service is temporarily unavailable, please try again later.',
      timestamp: expect.any(String),
      path: '/bookings',
    });
    expect(errorLog).toHaveBeenCalled();
  });

  it('maps a Redis connection failure to 503', () => {
    const error = Object.assign(new Error('connect ECONNREFUSED'), {
      code: 'ECONNREFUSED',
    });
    filter.catch(error, host);

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 503, path: '/bookings' })
    );
  });

  it('passes through HttpException responses unchanged', () => {
    const exception = new HttpException(
      { statusCode: 404, message: 'Booking not found', error: 'Not Found' },
      404
    );
    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith(exception.getResponse());
    expect(errorLog).not.toHaveBeenCalled();
  });

  it('hides unknown exception details behind a logged 500', () => {
    filter.catch(new Error('sensitive database detail'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
      timestamp: expect.any(String),
      path: '/bookings',
    });
    expect(errorLog).toHaveBeenCalled();
  });
});
