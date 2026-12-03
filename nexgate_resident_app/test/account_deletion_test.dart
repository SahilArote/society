import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:nexgate_resident_app/core/constants/api_endpoints.dart';
import 'package:nexgate_resident_app/features/auth/login_screen.dart';
import 'package:nexgate_resident_app/features/profile/profile_screen.dart';
import 'package:nexgate_resident_app/models/user_model.dart';
import 'package:nexgate_resident_app/services/api_service.dart';
import 'package:nexgate_resident_app/services/auth_service.dart';
import 'package:nexgate_resident_app/services/storage_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  int nextStatusCode = 200;
  Map<String, dynamic>? nextErrorBody;
  final List<Map<String, dynamic>> requests = [];
  final Map<String, String> secureStoreMemory = {};

  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;

    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
      const MethodChannel('com.nexgate.resident/phone'),
      (MethodCall call) async {
        if (call.method == 'getAppVersion') {
          return {'version': '1.1.1', 'buildNumber': '19'};
        }
        return true;
      },
    );

    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
      const MethodChannel('plugins.it_nomads.com/flutter_secure_storage'),
      (MethodCall call) async {
        final args = (call.arguments as Map?)?.cast<dynamic, dynamic>() ?? {};
        final key = args['key']?.toString();
        if (call.method == 'read' && key != null) {
          return secureStoreMemory[key];
        } else if (call.method == 'write' && key != null) {
          secureStoreMemory[key] = args['value']?.toString() ?? '';
          return null;
        } else if (call.method == 'delete' && key != null) {
          secureStoreMemory.remove(key);
          return null;
        }
        return null;
      },
    );

    ApiService.clientOverride = MockClient((http.Request request) async {
      requests.add({
        'method': request.method,
        'path': request.url.path,
        'url': request.url.toString(),
        'auth': request.headers[HttpHeaders.authorizationHeader],
        'body': request.body,
      });

      if (nextStatusCode == 200) {
        return http.Response(
          jsonEncode({
            'success': true,
            'message': 'Account permanently deleted',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      return http.Response(
        jsonEncode(
          nextErrorBody ??
              {
                'success': false,
                'error': {
                  'code': 'SERVER_ERROR',
                  'message': 'Simulated server deletion error',
                },
              },
        ),
        nextStatusCode,
        headers: {'content-type': 'application/json'},
      );
    });
  });

  tearDownAll(() {
    ApiService.clientOverride = null;
    ApiEndpoints.baseUrl = ApiEndpoints.defaultBaseUrl;
  });

  Future<void> seedLoggedInResident() async {
    requests.clear();
    nextErrorBody = null;
    secureStoreMemory.clear();
    SharedPreferences.setMockInitialValues({});
    await StorageService.init();
    const user = UserModel(
      id: 'res_test_01',
      name: 'Test Resident',
      mobile: '9876543210',
      role: 'RESIDENT',
      societyId: 'soc_greengate',
      flatId: 'flat_a101',
      flatNumber: 'A-101',
      wing: 'Wing A',
      societyName: 'Eco Residency',
    );
    await StorageService.saveToken('jwt_test_token_123');
    await StorageService.saveUser(user);
    await StorageService.savePendingRegistration({'mobile': '9876543210'});
    await StorageService.saveBlockedUserIds(['usr_blocked_1']);
    AuthService.currentUser.value = user;
  }

  testWidgets('Delete Account requires DELETE confirmation and handles 500 server error safely',
      (WidgetTester tester) async {
    await seedLoggedInResident();
    nextStatusCode = 500;

    await tester.pumpWidget(const MaterialApp(home: ProfileScreen()));
    await tester.pumpAndSettle();

    final deleteTile = find.text('Delete Account');
    expect(deleteTile, findsOneWidget);
    await tester.ensureVisible(deleteTile);
    await tester.tap(deleteTile);
    await tester.pumpAndSettle();

    expect(find.text('Delete Account Permanently'), findsOneWidget);

    final confirmBtnFinder = find.widgetWithText(ElevatedButton, 'Permanently Delete');
    expect(tester.widget<ElevatedButton>(confirmBtnFinder).onPressed, isNull);

    await tester.enterText(find.byType(TextField), 'DELETE');
    await tester.pump();
    expect(tester.widget<ElevatedButton>(confirmBtnFinder).onPressed, isNotNull);

    await tester.tap(confirmBtnFinder);
    await tester.pumpAndSettle();

    expect(find.textContaining('Simulated server deletion error'), findsOneWidget);
    expect(AuthService.currentUser.value, isNotNull);
    expect(StorageService.getToken(), 'jwt_test_token_123');
    expect(requests.length, 1);
    expect(requests.first['method'], 'DELETE');
    expect(requests.first['path'], '/api/resident/account');
  });

  testWidgets('Delete Account 401 session revoked clears local session safely',
      (WidgetTester tester) async {
    await seedLoggedInResident();
    nextStatusCode = 401;
    nextErrorBody = {
      'success': false,
      'error': {
        'code': 'SESSION_REVOKED',
        'message': 'Session invalidated',
      },
    };

    await tester.pumpWidget(const MaterialApp(home: ProfileScreen()));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.text('Delete Account'));
    await tester.tap(find.text('Delete Account'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'DELETE');
    await tester.pump();

    await tester.tap(find.widgetWithText(ElevatedButton, 'Permanently Delete'));
    await tester.pumpAndSettle();

    expect(requests.length, 1);
    expect(requests.first['method'], 'DELETE');
    expect(requests.first['path'], '/api/resident/account');
    expect(StorageService.getToken(), isNull);
    expect(StorageService.getUser(), isNull);
    expect(AuthService.currentUser.value, isNull);
  });

  testWidgets('Confirmed Delete Account calls DELETE /api/resident/account, clears session, routes to LoginScreen',
      (WidgetTester tester) async {
    await seedLoggedInResident();
    nextStatusCode = 200;

    await tester.pumpWidget(const MaterialApp(home: ProfileScreen()));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.text('Delete Account'));
    await tester.tap(find.text('Delete Account'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), 'delete');
    await tester.pump();

    await tester.tap(find.widgetWithText(ElevatedButton, 'Permanently Delete'));
    await tester.pumpAndSettle();

    expect(requests.length, 1);
    expect(requests.first['method'], 'DELETE');
    expect(requests.first['path'], '/api/resident/account');
    expect(requests.first['auth'], 'Bearer jwt_test_token_123');
    expect(jsonDecode(requests.first['body'] as String)['confirmation'], 'DELETE');

    expect(AuthService.currentUser.value, isNull);
    expect(StorageService.getToken(), isNull);
    expect(StorageService.getUser(), isNull);
    expect(StorageService.getPendingRegistration(), isNull);
    expect(StorageService.getBlockedUserIds(), isEmpty);
    expect(find.byType(LoginScreen), findsOneWidget);
  });
}
