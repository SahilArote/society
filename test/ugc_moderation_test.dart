import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:nexgate_resident_app/core/theme/app_theme.dart';
import 'package:nexgate_resident_app/features/community/lost_found_detail_screen.dart';
import 'package:nexgate_resident_app/features/community/lost_found_tab.dart';
import 'package:nexgate_resident_app/features/community/report_item_screen.dart';
import 'package:nexgate_resident_app/models/lost_found_model.dart';
import 'package:nexgate_resident_app/models/user_model.dart';
import 'package:nexgate_resident_app/services/api_service.dart';
import 'package:nexgate_resident_app/services/auth_service.dart';
import 'package:nexgate_resident_app/services/storage_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final List<Map<String, dynamic>> requests = [];
  final Map<String, String> secureStoreMemory = {};
  final Set<String> serverBlockedUserIds = {};
  List<Map<String, dynamic>> serverLostFoundItems = [];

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

    ApiService.clientOverride = MockClient((http.Request request) async {
      requests.add({
        'method': request.method,
        'path': request.url.path,
        'auth': request.headers[HttpHeaders.authorizationHeader],
        'body': request.body,
      });

      if (request.url.path.endsWith('/resident/community/reports') &&
          request.method == 'POST') {
        return http.Response(
          jsonEncode({
            'success': true,
            'message': 'Report submitted for moderator review.',
            'data': {'reportId': 'rep_test_01', 'autoHidden': false, 'reportCount': 1},
          }),
          201,
          headers: {'content-type': 'application/json'},
        );
      }

      if (request.url.path.contains('/resident/community/users/') &&
          request.url.path.endsWith('/block')) {
        final segments = request.url.pathSegments;
        final usersIdx = segments.indexOf('users');
        final targetId = usersIdx >= 0 ? segments[usersIdx + 1] : '';
        if (request.method == 'POST') {
          serverBlockedUserIds.add(targetId);
          return http.Response(
            jsonEncode({
              'success': true,
              'message': 'User blocked.',
              'data': {'blockedUserId': targetId, 'alreadyBlocked': false},
            }),
            201,
            headers: {'content-type': 'application/json'},
          );
        } else if (request.method == 'DELETE') {
          serverBlockedUserIds.remove(targetId);
          return http.Response(
            jsonEncode({
              'success': true,
              'data': {'unblocked': true, 'targetUserId': targetId},
            }),
            200,
            headers: {'content-type': 'application/json'},
          );
        }
      }

      if (request.url.path.endsWith('/resident/community/blocked-users') &&
          request.method == 'GET') {
        final list = serverBlockedUserIds
            .map((id) => {
                  'blockedUserId': id,
                  'blockedUserName': 'Blocked Neighbor',
                  'blockedUserFlat': 'B-204',
                })
            .toList();
        return http.Response(
          jsonEncode({'success': true, 'data': list}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }

      if (request.url.path.endsWith('/resident/community/lost-found') &&
          request.method == 'GET') {
        final visible = serverLostFoundItems
            .where((item) => !serverBlockedUserIds.contains(item['authorId']))
            .toList();
        return http.Response(
          jsonEncode({'success': true, 'data': visible}),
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

  Future<void> seedResident({List<String> initialBlocked = const []}) async {
    requests.clear();
    serverBlockedUserIds
      ..clear()
      ..addAll(initialBlocked);
    secureStoreMemory.clear();
    SharedPreferences.setMockInitialValues({});
    await StorageService.init();
    const user = UserModel(
      id: 'res_me_01',
      name: 'Current Resident',
      mobile: '9876543210',
      role: 'RESIDENT',
      societyId: 'soc_alpha',
      flatId: 'flat_a101',
      flatNumber: 'A-101',
      wing: 'A',
      societyName: 'Alpha Residency',
    );
    await StorageService.saveToken('jwt_alpha_resident');
    await StorageService.saveUser(user);
    await StorageService.saveBlockedUserIds(initialBlocked);
    AuthService.currentUser.value = user;

    serverLostFoundItems = [
      {
        'id': 'lf_other_01',
        'societyId': 'soc_alpha',
        'authorId': 'res_other_01',
        'authorName': 'Other Neighbor',
        'authorFlat': 'Flat B-204',
        'authorPhone': '+91-9999911111',
        'type': 'LOST',
        'title': 'Lost Parcel Box',
        'description': 'Left near Lobby',
        'category': 'Other',
        'location': 'Wing B Lobby',
        'incidentDate': DateTime.now().toIso8601String(),
        'status': 'ACTIVE',
        'moderationStatus': 'APPROVED',
        'createdAt': DateTime.now().toIso8601String(),
      },
      {
        'id': 'lf_mine_01',
        'societyId': 'soc_alpha',
        'authorId': 'res_me_01',
        'authorName': 'Current Resident',
        'authorFlat': 'Flat A-101',
        'type': 'FOUND',
        'title': 'Found Car Key',
        'description': 'Found near parking slot 4',
        'category': 'Keys',
        'location': 'Basement 1',
        'incidentDate': DateTime.now().toIso8601String(),
        'status': 'ACTIVE',
        'moderationStatus': 'APPROVED',
        'createdAt': DateTime.now().toIso8601String(),
      },
    ];
  }

  testWidgets('ReportItemScreen requires Community Guidelines consent and blocks spam URLs',
      (WidgetTester tester) async {
    await seedResident();

    await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, home: const ReportItemScreen()));
    await tester.pumpAndSettle();

    expect(find.text('I agree to NexGate Community Guidelines'), findsOneWidget);

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Lost Keys');
    await tester.enterText(fields.at(1), 'Lobby');
    await tester.enterText(fields.at(2), 'Visit https://spam-link.example now');

    final submitFinder = find.text('Post Lost Item Alert');
    await tester.ensureVisible(submitFinder);
    await tester.tap(submitFinder);
    await tester.pump();

    expect(
      find.textContaining('External links and promotional URLs are not permitted'),
      findsOneWidget,
    );
  });

  testWidgets('LostFoundDetailScreen allows reporting and blocking other authors, never own posts',
      (WidgetTester tester) async {
    await seedResident();

    final ownItem = LostFoundModel.fromJson(serverLostFoundItems[1]);
    await tester.pumpWidget(
      MaterialApp(
        key: const ValueKey('own_post'),
        theme: AppTheme.lightTheme,
        home: LostFoundDetailScreen(item: ownItem),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Report Post'), findsNothing);
    expect(find.text('Block Author'), findsNothing);

    final otherItem = LostFoundModel.fromJson(serverLostFoundItems[0]);
    await tester.pumpWidget(
      MaterialApp(
        key: const ValueKey('other_post'),
        theme: AppTheme.lightTheme,
        home: LostFoundDetailScreen(item: otherItem),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Report Post'), findsOneWidget);
    expect(find.text('Block Author'), findsOneWidget);

    await tester.ensureVisible(find.text('Report Post'));
    await tester.tap(find.text('Report Post'));
    await tester.pumpAndSettle();

    expect(find.text('Report Community Post'), findsOneWidget);
    final spamOption = find.text('Spam, advertisements, or repetitive posts');
    await tester.ensureVisible(spamOption);
    await tester.tap(spamOption);
    await tester.pump();

    final submitReportBtn = find.widgetWithText(ElevatedButton, 'Submit Report');
    await tester.ensureVisible(submitReportBtn);
    await tester.tap(submitReportBtn);
    await tester.pumpAndSettle();

    final repReq = requests.firstWhere(
      (r) => r['path'] == '/api/resident/community/reports' && r['method'] == 'POST',
    );
    expect(jsonDecode(repReq['body'] as String)['reason'], 'SPAM');
    expect(find.textContaining('Report submitted for moderator review'), findsOneWidget);

    // Dismiss confirmation SnackBar cleanly so it does not cover bottom action buttons in viewport
    ScaffoldMessenger.of(tester.element(find.byType(LostFoundDetailScreen))).clearSnackBars();
    await tester.pumpAndSettle();

    // Block Author flow
    await tester.ensureVisible(find.text('Block Author'));
    await tester.tap(find.text('Block Author'));
    await tester.pumpAndSettle();

    expect(find.text('Block Other Neighbor?'), findsOneWidget);
    await tester.tap(find.widgetWithText(ElevatedButton, 'Block User'));
    await tester.pumpAndSettle();

    expect(
      requests.any(
        (r) =>
            r['path'] == '/api/resident/community/users/res_other_01/block' &&
            r['method'] == 'POST',
      ),
      isTrue,
    );
    expect(StorageService.getBlockedUserIds(), contains('res_other_01'));
  });

  testWidgets('LostFoundTab filters blocked users across restarts and lets user unblock',
      (WidgetTester tester) async {
    await seedResident(initialBlocked: ['res_other_01']);

    await tester.pumpWidget(MaterialApp(theme: AppTheme.lightTheme, home: const LostFoundTab()));
    await tester.pumpAndSettle();

    // Blocked neighbor post must not appear; own post appears
    expect(find.text('Lost Parcel Box'), findsNothing);
    expect(find.text('Found Car Key'), findsOneWidget);
    expect(find.text('Blocked (1)'), findsOneWidget);

    // Open Blocked Users sheet and unblock
    await tester.tap(find.text('Blocked (1)'));
    await tester.pumpAndSettle();

    expect(find.text('Blocked Users'), findsOneWidget);
    await tester.tap(find.text('Unblock'));
    await tester.pumpAndSettle();

    expect(
      requests.any(
        (r) =>
            r['path'] == '/api/resident/community/users/res_other_01/block' &&
            r['method'] == 'DELETE',
      ),
      isTrue,
    );
    expect(StorageService.getBlockedUserIds(), isEmpty);
  });

  testWidgets('Posted By Resident card and Call button render horizontally without vertical wrapping under AppTheme',
      (WidgetTester tester) async {
    await seedResident();
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    final itemWithPhone = LostFoundModel(
      id: 'lf_demo_bag',
      societyId: 'soc_alpha',
      authorId: 'res_demo_01',
      authorName: 'Apple Review Demo',
      authorFlat: 'Flat Demo Wing - DEMO-101',
      authorPhone: '+91-9999911111',
      type: 'LOST',
      title: 'bag',
      description: 'black in colour',
      category: 'Bags',
      location: 'Main Gate',
      incidentDate: DateTime(2026, 12, 3),
      status: 'ACTIVE',
      createdAt: DateTime(2026, 12, 3),
    );

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme,
        home: LostFoundDetailScreen(item: itemWithPhone),
      ),
    );
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    final nameFinder = find.text('Apple Review Demo');
    final flatFinder = find.text('Flat Demo Wing - DEMO-101');
    final callFinder = find.widgetWithText(ElevatedButton, 'Call');
    expect(nameFinder, findsOneWidget);
    expect(flatFinder, findsOneWidget);
    expect(callFinder, findsOneWidget);

    final nameSize = tester.getSize(nameFinder);
    final flatSize = tester.getSize(flatFinder);
    final callSize = tester.getSize(callFinder);
    expect(nameSize.width, greaterThan(120));
    expect(nameSize.height, lessThan(55));
    expect(flatSize.width, greaterThan(120));
    expect(flatSize.height, lessThan(55));
    expect(callSize.width, lessThan(120));

    // Also verify ReportItemScreen inline Camera & Gallery buttons do not expand to infinity
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme,
        home: const ReportItemScreen(),
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    final cameraBtn = find.widgetWithText(ElevatedButton, 'Camera');
    final galleryBtn = find.widgetWithText(OutlinedButton, 'Gallery');
    await tester.ensureVisible(cameraBtn);
    expect(tester.getSize(cameraBtn).width, lessThan(180));
    expect(tester.getSize(galleryBtn).width, lessThan(180));
  });
}
