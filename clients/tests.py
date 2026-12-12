from django.contrib.auth.models import Group, User
from django.test import TestCase
from django.urls import reverse

from orders.models import Client, Manager, Vehicle


class VehicleCommentUpdateTests(TestCase):
    def setUp(self):
        manager_group, _ = Group.objects.get_or_create(name='manager')
        self.manager_user = User.objects.create_user(username='manager', password='pass12345')
        self.manager_user.groups.add(manager_group)
        Manager.objects.create(user=self.manager_user, name='Test Manager', phone='+70000000000')

        client_user = User.objects.create_user(username='client', password='pass12345')
        self.client_profile = Client.objects.create(
            user=client_user,
            name='Test Client',
            phone='+71111111111',
        )
        other_client_user = User.objects.create_user(username='other-client', password='pass12345')
        self.other_client = Client.objects.create(
            user=other_client_user,
            name='Other Client',
            phone='+72222222222',
        )
        self.vehicle = Vehicle.objects.create(
            client=self.client_profile,
            manufacture='Test make',
            model='Test model',
            year=2020,
            comment='Old comment',
        )

    def update_comment(self, client_pk=None, data=None):
        return self.client.post(
            reverse('clients:vehicle_comment', args=[
                client_pk or self.client_profile.pk,
                self.vehicle.pk,
            ]),
            data=data if data is not None else {'comment': 'Updated comment'},
        )

    def test_manager_can_update_vehicle_comment(self):
        self.client.login(username='manager', password='pass12345')

        response = self.update_comment()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'comment': 'Updated comment'})
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.comment, 'Updated comment')

    def test_empty_comment_clears_existing_comment(self):
        self.client.login(username='manager', password='pass12345')

        response = self.update_comment(data={'comment': ''})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'comment': ''})
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.comment, '')

    def test_vehicle_must_belong_to_client_in_url(self):
        self.client.login(username='manager', password='pass12345')

        response = self.update_comment(client_pk=self.other_client.pk)

        self.assertEqual(response.status_code, 404)
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.comment, 'Old comment')

    def test_update_requires_manager_login(self):
        response = self.update_comment()

        self.assertEqual(response.status_code, 302)
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.comment, 'Old comment')

    def test_authenticated_non_manager_is_denied(self):
        User.objects.create_user(username='outsider', password='pass12345')
        self.client.login(username='outsider', password='pass12345')

        response = self.update_comment()

        self.assertEqual(response.status_code, 403)
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.comment, 'Old comment')

    def test_missing_comment_is_rejected(self):
        self.client.login(username='manager', password='pass12345')

        response = self.update_comment(data={})

        self.assertEqual(response.status_code, 400)
        self.vehicle.refresh_from_db()
        self.assertEqual(self.vehicle.comment, 'Old comment')
