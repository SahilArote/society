import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:nexgate_resident_app/features/auth/login_screen.dart';
import 'package:nexgate_resident_app/features/auth/otp_verify_screen.dart';
import 'package:nexgate_resident_app/features/auth/register_screen.dart';
import 'package:nexgate_resident_app/models/user_model.dart';
import 'package:nexgate_resident_app/services/api_service.dart';
import 'package:nexgate_resident_app/services/auth_service.dart';
import 'package:nexgate_resident_app/services/storage_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final List<Map<String, dynamic>> requests = [];
  final Map<String, String> secureStoreMemory = {};

  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;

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

    ApiService.clientOverride = MockClient((http.Request req) async {
      requests.add({
        'method': req.method,
        'path': req.url.path,
        'query': req.url.queryParameters,
        'auth': req.headers[HttpHeaders.authorizationHeader],
        'body': req.body,
      });

      final path = req.url.path;

      if (path.endsWith('/auth/registration/societies')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {'id': 'soc_greengate', 'name': 'Eco Residency', 'city': 'Pune', 'state': 'Maharashtra'},
              {'id': 'soc_beta', 'name': 'Beta Towers', 'city': 'Mumbai', 'state': 'Maharashtra'},
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/auth/registration/flats')) {
        final socId = req.url.queryParameters['societyId'] ?? 'soc_greengate';
        if (socId == 'soc_beta') {
          return http.Response(
            jsonEncode({
              'success': true,
              'data': {
                'wings': ['Wing B'],
                'floors': {
                  'Wing B': [2],
                },
                'flats': [
                  {
                    'id': 'flat_b201',
                    'flatNumber': 'B-201',
                    'wing': 'Wing B',
                    'floor': 2,
                    'isOccupied': false,
                  },
                ],
              },
            }),
            200,
            headers: {'content-type': 'application/json'},
          );
        }
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {
              'wings': ['Tower A'],
              'floors': {
                'Tower A': [1],
              },
              'flats': [
                {
                  'id': 'flat_a101',
                  'flatNumber': 'A-101',
                  'wing': 'Tower A',
                  'floor': 1,
                  'isOccupied': false,
                },
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/auth/registration/submit') && req.method == 'POST') {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {'registrationId': 'reg_beta_01', 'status': 'PENDING'},
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/auth/registration/status')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {'status': 'PENDING', 'isRegistered': false},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/auth/resident/send-otp')) {
        return http.Response(
          jsonEncode({'success': true, 'message': 'Verification code dispatched'}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/auth/resident/verify-otp')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {
              'token': 'jwt_demo_resident',
              'user': {
                'id': 'res_demo_1',
                'name': 'Apple Review Demo',
                'mobile': '9999911111',
                'role': 'RESIDENT',
                'societyId': 'soc_greengate',
                'flatId': 'flat_a101',
                'flatNumber': 'DEMO-101',
                'wing': 'Demo Wing',
                'societyName': 'Eco Residency',
              },
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/visitor-requests') && req.method == 'GET') {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {
                'id': 'vr_1',
                'visitorName': 'Courier Partner',
                'purpose': 'Delivery',
                'visitorType': 'delivery',
                'status': 'PENDING',
                'flatNumber': 'DEMO-101',
                'requestedAt': DateTime.now().toIso8601String(),
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.contains('/visitor-requests/') && (path.endsWith('/approve') || path.endsWith('/reject'))) {
        return http.Response(
          jsonEncode({'success': true, 'data': {'id': 'vr_1'}}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/invites/resident') && req.method == 'POST') {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {
              'id': 'inv_1',
              'visitorName': 'Guest Two',
              'passCode': '482910',
              'purpose': 'guest',
              'status': 'ACTIVE',
              'validFrom': DateTime.now().toIso8601String(),
              'validUntil': DateTime.now().add(const Duration(hours: 24)).toIso8601String(),
              'createdAt': DateTime.now().toIso8601String(),
            },
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/invites/resident') && req.method == 'GET') {
        return http.Response(
          jsonEncode({'success': true, 'data': []}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/resident/services')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': [
              {
                'id': 'svc_1',
                'societyId': 'soc_greengate',
                'name': 'Rapid Plumbing',
                'category': 'Plumbing',
                'serviceType': 'VENDOR',
                'phone': '9876500000',
                'rating': 4.8,
                'reviewCount': 12,
                'isVerified': true,
                'createdAt': DateTime.now().toIso8601String(),
              },
            ],
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/resident/maintenance/current-bill')) {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {
              'id': 'inv_nov',
              'invoiceNumber': 'INV-NOV-101',
              'billingPeriod': 'Nov 2026',
              'dueDate': '2026-12-10',
              'totalAmount': 2500,
              'paidAmount': 0,
              'status': 'UNPAID',
              'breakdown': [
                {'title': 'Maintenance', 'amount': 2500},
              ],
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/resident/maintenance/history')) {
        return http.Response(
          jsonEncode({'success': true, 'data': []}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/resident/family-members') && req.method == 'POST') {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {'id': 'fam_1', 'name': 'Asha Demo', 'relation': 'Spouse'},
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/resident/vehicles') && req.method == 'POST') {
        return http.Response(
          jsonEncode({
            'success': true,
            'data': {'id': 'veh_1', 'vehicleNumber': 'MH12AB1234', 'vehicleType': 'CAR'},
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }

      if (path.endsWith('/notifications')) {
        return http.Response(
          jsonEncode({'success': true, 'data': []}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      return http.Response(
        jsonEncode({'success': true, 'data': {}}),
        200,
        headers: {'content-type': 'application/json'},
      );
    });
  });

  tearDownAll(() {
    ApiService.clientOverride = null;
  });

  Future<void> initFreshPrefs({bool loggedIn = false}) async {
    requests.clear();
    secureStoreMemory.clear();
    SharedPreferences.setMockInitialValues({});
    await StorageService.init();
    if (loggedIn) {
      const user = UserModel(
        id: 'res_demo_1',
        name: 'Apple Review Demo',
        mobile: '9999911111',
        role: 'RESIDENT',
        societyId: 'soc_greengate',
        flatId: 'flat_a101',
        flatNumber: 'DEMO-101',
        wing: 'Demo Wing',
        societyName: 'Eco Residency',
      );
      await StorageService.saveToken('jwt_demo_resident');
      await StorageService.saveUser(user);
      AuthService.currentUser.value = user;
    } else {
      AuthService.currentUser.value = null;
    }
  }

  testWidgets('RegisterScreen supports selecting a society before picking wing, floor, and flat',
      (WidgetTester tester) async {
    await initFreshPrefs();

    await tester.pumpWidget(const MaterialApp(home: RegisterScreen()));
    await tester.pumpAndSettle();

    // Step 1: Enter name & mobile
    final textFields = find.byType(TextField);
    await tester.enterText(textFields.at(0), 'New Beta Resident');
    await tester.enterText(textFields.at(1), '9111122222');
    await tester.pump();

    final nextStep1 = find.text('Next: Select Flat');
    await tester.ensureVisible(nextStep1);
    await tester.tap(nextStep1);
    await tester.pumpAndSettle();

    // Step 2: Residential Society dropdown loaded Eco Residency & Beta Towers
    expect(find.text('Residential Society'), findsOneWidget);
    expect(find.textContaining('Eco Residency'), findsOneWidget);

    await tester.tap(find.byType(DropdownButtonFormField<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Beta Towers (Mumbai)').last);
    await tester.pumpAndSettle();

    expect(
      requests.any(
        (r) =>
            r['path'] == '/api/auth/registration/flats' &&
            (r['query'] as Map)['societyId'] == 'soc_beta',
      ),
      isTrue,
    );

    // Select unit B-201 in Beta Towers
    final flatChip = find.text('B-201');
    await tester.ensureVisible(flatChip);
    await tester.tap(flatChip);
    await tester.pumpAndSettle();

    final reviewBtn = find.text('Continue to Review');
    await tester.ensureVisible(reviewBtn);
    await tester.tap(reviewBtn);
    await tester.pumpAndSettle();

    // Step 3: Review displays Beta Towers and submits societyId=soc_beta
    expect(find.text('Beta Towers'), findsOneWidget);
    final submitBtn = find.text('Submit for Admin Approval');
    await tester.ensureVisible(submitBtn);
    await tester.tap(submitBtn);
    await tester.pumpAndSettle();

    final subReq = requests.firstWhere((r) => r['path'] == '/api/auth/registration/submit');
    final body = jsonDecode(subReq['body'] as String) as Map<String, dynamic>;
    expect(body['societyId'], 'soc_beta');
    expect(body['flatNumber'], 'B-201');
    expect(find.text('Approval Pending'), findsOneWidget);

    // Unmount RegisterScreen cleanly so its polling timer cancels
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump();
  });

  testWidgets('LoginScreen dispatches OTP and navigates to OtpVerifyScreen',
      (WidgetTester tester) async {
    await initFreshPrefs();

    await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField).first, '9999911111');
    await tester.pump();

    final sendBtn = find.text('Send Verification Code');
    await tester.ensureVisible(sendBtn);
    await tester.tap(sendBtn);
    await tester.pumpAndSettle();

    expect(
      requests.any((r) => r['path'] == '/api/auth/resident/send-otp'),
      isTrue,
    );
    expect(find.byType(OtpVerifyScreen), findsOneWidget);
  });

  test('Regression check for Visitors, Invites, Services, Maintenance, Household & Notifications APIs',
      () async {
    await initFreshPrefs(loggedIn: true);

    final verifyData = await ApiService.verifyOtp('9999911111', '123456');
    expect((verifyData['data'] as Map)['token'], 'jwt_demo_resident');

    final visitors = await ApiService.fetchVisitorRequests();
    expect(visitors.length, 1);
    expect(await ApiService.approveVisitorRequest('vr_1'), isTrue);
    expect(await ApiService.rejectVisitorRequest('vr_1', reason: 'Not expecting'), isTrue);

    final invite = await ApiService.createInvite(visitorName: 'Guest Two', purpose: 'guest');
    expect(invite.passCode, '482910');
    await ApiService.fetchInvites();
    expect(await ApiService.cancelInvite('inv_1'), isTrue);

    final services = await ApiService.fetchServices();
    expect(services.first.name, 'Rapid Plumbing');

    final bill = await ApiService.fetchCurrentMaintenanceBill();
    expect(bill.totalAmount, 2500);
    expect(await ApiService.fetchMaintenanceHistory(), isEmpty);

    final fam = await ApiService.addFamilyMember(name: 'Asha Demo', relationship: 'Spouse');
    expect(fam.name, 'Asha Demo');

    final veh = await ApiService.addVehicle(number: 'MH12AB1234', type: 'CAR');
    expect(veh.number, 'MH12AB1234');

    final notifications = await ApiService.fetchNotifications();
    expect(notifications, isEmpty);
  });
}
